/**
 * Content-script entry for chatgpt.com. Mirrors the Claude adapter's flow:
 *   1. Parse conversation id from URL.
 *   2. Steal a Bearer token captured by hook.js.
 *   3. Fetch raw conversation JSON.
 *   4. Normalize → NormalizedConversation.
 *   5. Resolve image bytes (md + zip) and binary attachments (zip only).
 *   6. Render markdown / build zip and trigger download from the page.
 */
(function () {
  const ns = (self.__exporter = self.__exporter || {});
  const { chatgptApi, chatgptSidebar, chatgptNormalize, markdown, zip, download, utils } = ns;
  const { sanitizeFilename, todayStamp, utf8ToBytes, log } = utils;

  const handleExport = async ({ mode, includeReasoning, includeDates, link, dateFormat, inlineImages, inlineTextFiles, attachmentsAsMarkdown }) => {
    const convId = chatgptApi.parseConvIdFromUrl(location.href);
    if (!convId) {
      return { ok: false, error: 'Not on a chatgpt.com conversation page.' };
    }

    let token;
    try {
      token = await chatgptApi.getAccessToken();
    } catch (err) {
      return { ok: false, error: err instanceof Error ? err.message : String(err) };
    }

    const raw = await chatgptApi.fetchConversation(convId, token);

    // Entity side panels opened in this tab (hook-iso.js keeps their streams;
    // they can't be fetched from the server, see chatgpt/sidebar.js).
    const messageIds = new Set(raw && raw.mapping ? Object.keys(raw.mapping) : []);
    const captures = chatgptSidebar.capturesFor(chatgptSidebar.stored(), convId, messageIds);
    const entityPanels = chatgptSidebar.panelsFor(captures);
    if (ns.dev && ns.dev.notePageCapture) {
      // Debug HAR: this chat's panel streams as the page received them --
      // also the ones that didn't decode, that's when they're needed.
      for (const c of captures) {
        ns.dev.notePageCapture({
          kind: 'chatgpt-sidebar',
          method: 'POST',
          url: c.url,
          requestBody: c.request,
          mime: 'text/event-stream',
          text: c.stream,
          capturedAt: c.capturedAt,
        });
      }
    }

    const { conversation, imageRefs, binaryAttachmentRefs, textFileRefs } =
      chatgptNormalize.normalize(raw, { inlineTextFiles, entityPanels });

    // Images: zip always fetches (writes to /assets/); md respects the
    // inlineImages toggle. When skipped, empty bytes from normalize() turn
    // into `_[image: name]_` placeholders via markdown.js.
    if (mode === 'zip' || inlineImages) {
      for (const { turnIndex, blockIndex, ref } of imageRefs) {
        const block = conversation.turns[turnIndex].blocks[blockIndex];
        try {
          const r = await chatgptApi.fetchFile(ref.fileId, convId, token);
          block.bytes = r.bytes;
          if (r.mime) block.mime = r.mime;
          if (r.fileName) block.name = r.fileName;
        } catch (err) {
          const msg = err instanceof Error ? err.message : String(err);
          log.fetchFailed('chatgpt image fetch failed', ref.fileId, msg);
          block.fetchError = msg;
        }
      }
    }

    // Non-image binaries: only fetched in zip mode (md mode shows file name).
    // Two flavors share this loop:
    //   - regular uploads     → fetchFile(fileUuid, convId, token)
    //   - sandbox/interpreter → fetchSandboxFile(convId, msgId, path, token)
    // The latter is identified by `att.isSandbox` set during normalize.
    // A sandbox file linked from several messages may have been rewritten
    // in between; the download is per message, so the latest link gives
    // the latest version. An earlier one is the fallback (the first link
    // is what older exports used).
    const fetchSandbox = async (att) => {
      const ids = (Array.isArray(att.sandboxMessageIds) && att.sandboxMessageIds.length
        ? att.sandboxMessageIds
        : [att.sandboxMessageId]).slice().reverse();
      let lastErr;
      for (const id of ids) {
        try {
          return await chatgptApi.fetchSandboxFile(convId, id, att.sandboxPath, token);
        } catch (err) {
          lastErr = err;
        }
      }
      throw lastErr;
    };

    if (mode === 'zip') {
      for (const { turnIndex, attIndex } of binaryAttachmentRefs) {
        const att = conversation.turns[turnIndex].attachments[attIndex];
        try {
          const r = att.isSandbox ? await fetchSandbox(att) : await chatgptApi.fetchFile(att.fileUuid, convId, token);
          att.bytes = r.bytes;
          if (r.mime && (!att.mime || att.mime === 'application/octet-stream')) {
            att.mime = r.mime;
          }
          if (r.fileName && !att.fileName) att.fileName = r.fileName;
        } catch (err) {
          log.fetchFailed('chatgpt file fetch failed', att.fileName, err);
          // Mark so markdown renderer can show the file as expired/removed
          // instead of emitting a dangling link to a file the zip doesn't
          // contain.
          att.fetchError = err instanceof Error ? err.message : String(err);
        }
      }
    }

    // md with inline images: sandbox pictures shown as `![alt](sandbox:…)`
    // (generated charts) become data URLs, like any other inline image.
    // Other sandbox files stay links -- md mode has nowhere to put them.
    const sandboxRewriteMap = new Map();
    if (mode !== 'zip' && inlineImages) {
      for (const { turnIndex, attIndex } of binaryAttachmentRefs) {
        const att = conversation.turns[turnIndex].attachments[attIndex];
        if (!att.isSandbox || !att.asImage) continue;
        try {
          const r = await fetchSandbox(att);
          const mime = utils.sniffImageMime(r.bytes);
          if (mime) sandboxRewriteMap.set(att.sandboxPath, `data:${mime};base64,${utils.uint8ToBase64(r.bytes)}`);
        } catch (err) {
          log.fetchFailed('chatgpt sandbox image fetch failed', att.fileName, err);
        }
      }
    }

    // Text files (only when inlineTextFiles is on): fetch content as UTF-8.
    if (inlineTextFiles) {
      for (const { turnIndex, attIndex } of textFileRefs) {
        const att = conversation.turns[turnIndex].attachments[attIndex];
        try {
          const r = await chatgptApi.fetchFile(att.fileUuid, convId, token);
          const decoder = new TextDecoder('utf-8', { fatal: false });
          att.text = decoder.decode(r.bytes);
          att.category = 'text';
          delete att.needsContentFetch;
        } catch (err) {
          log.fetchFailed('chatgpt text file fetch failed', att.fileName, err);
        }
      }
    }

    const baseName = sanitizeFilename(conversation.title || 'chatgpt-conversation');
    const stamp = todayStamp();
    const innerBase = `${baseName}-${stamp}`;
    const filename = `${innerBase}.${mode === 'zip' ? 'zip' : 'md'}`;

    if (mode === 'zip') {
      const blob = await zip.build(conversation, {
        includeReasoning,
        includeDates,
        link,
        dateFormat,
        inlineImages,
        attachmentsAsMarkdown,
        sourceLabel: 'ChatGPT',
        innerName: innerBase,
      });
      download.triggerDownload(blob, filename);
    } else {
      const md = markdown.render(conversation, {
        mode: 'md',
        includeReasoning,
        includeDates,
        link,
        dateFormat,
        inlineImages,
        attachmentsAsMarkdown,
        sourceLabel: 'ChatGPT',
        sandboxRewriteMap,
      });
      const blob = new Blob([utf8ToBytes(md)], { type: 'text/markdown;charset=utf-8' });
      download.triggerDownload(blob, filename);
    }

    return { ok: true, filename };
  };

  ns.exportEntry.register('chatgpt', handleExport);
})();
