# Image search

_Source: Claude_  
_Model: claude-sonnet-5-5_  
_Created: 2026-12-01T10:00:00Z_  
_Updated: 2026-12-01T10:00:00Z_  

## Human

Show me Bryce Canyon.

---

## Assistant

**Tool call: `image_search`**

```json
{
  "query": "Bryce Canyon hoodoos",
  "max_results": 3
}
```

[![Hoodoos at Sunset Point](https://photos.example.org/photos/1.jpg)](https://photos.example.org/gallery/1/) [![Bryce Amphitheater](https://pics.example.net/photos/2.jpg)](https://pics.example.net/gallery/2/)

**Tool result**

```
<search_results>
<item index="1">
<page_content>Found and displayed 2 images for 'Bryce Canyon hoodoos'</page_content>
</item>
</search_results>
{
  "type": "image_gallery",
  "images": [
    {
      "id": "img_1",
      "url": "https://photos.example.org/photos/1.jpg",
      "thumbnail_url": "https://photos.example.org/photos/1.jpg",
      "title": "Hoodoos at Sunset Point",
      "source": "photos.example.org",
      "page_url": "https://photos.example.org/gallery/1/",
      "width": 1600,
      "height": 1067,
      "thumbnail_width": 1600,
      "thumbnail_height": 1067,
      "telemetry": "{\"imageId\":\"0000\"}"
    },
    {
      "id": "img_2",
      "url": "https://pics.example.net/photos/2.jpg",
      "thumbnail_url": "https://pics.example.net/photos/2.jpg",
      "title": "Bryce [Amphitheater]",
      "source": "pics.example.net",
      "page_url": "https://pics.example.net/gallery/2/",
      "width": 1600,
      "height": 1067,
      "thumbnail_width": 1600,
      "thumbnail_height": 1067,
      "telemetry": "{\"imageId\":\"0000\"}"
    }
  ],
  "is_expired": false,
  "spare_images": [
    {
      "id": "img_9",
      "url": "https://spare.example.org/photos/9.jpg",
      "thumbnail_url": "https://spare.example.org/photos/9.jpg",
      "title": "Spare, never shown",
      "source": "spare.example.org",
      "page_url": "https://spare.example.org/gallery/9/",
      "width": 1600,
      "height": 1067,
      "thumbnail_width": 1600,
      "thumbnail_height": 1067,
      "telemetry": "{\"imageId\":\"0000\"}"
    }
  ]
}
```

Here are the hoodoos.

---

## Human

And Arches?

---

## Assistant

**Tool call: `image_search`**

```json
{
  "query": "Delicate Arch"
}
```

[![Delicate Arch at dusk](https://photos.example.org/photos/3.jpg)](https://photos.example.org/gallery/3/)

**Tool result**

```
Found and displayed 1 images for 'Delicate Arch':
1. Delicate Arch at dusk
{
  "type": "image_gallery",
  "images": [
    {
      "id": "img_3",
      "url": "https://photos.example.org/photos/3.jpg",
      "thumbnail_url": "https://photos.example.org/photos/3.jpg",
      "title": "Delicate Arch at dusk",
      "source": "photos.example.org",
      "page_url": "https://photos.example.org/gallery/3/",
      "width": 1600,
      "height": 1067,
      "thumbnail_width": 1600,
      "thumbnail_height": 1067,
      "telemetry": "{\"imageId\":\"0000\"}"
    }
  ],
  "is_expired": false,
  "spare_images": [
    {
      "id": "img_9",
      "url": "https://spare.example.org/photos/9.jpg",
      "thumbnail_url": "https://spare.example.org/photos/9.jpg",
      "title": "Spare, never shown",
      "source": "spare.example.org",
      "page_url": "https://spare.example.org/gallery/9/",
      "width": 1600,
      "height": 1067,
      "thumbnail_width": 1600,
      "thumbnail_height": 1067,
      "telemetry": "{\"imageId\":\"0000\"}"
    }
  ]
}
```

**Tool call: `image_search`**

```json
{
  "query": "Landscape Arch"
}
```

**Tool error**

```
Image search failed.
```

**Tool call: `image_search`**

```json
{
  "query": "Double Arch"
}
```

**Tool result**

```
No images found.
```

Delicate Arch is the famous one.

---
