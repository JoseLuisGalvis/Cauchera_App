import { useEffect } from 'react';

function upsertMeta(attrName, attrValue, content) {
  if (!content) return;
  let tag = document.head.querySelector(`meta[${attrName}="${attrValue}"]`);
  if (!tag) {
    tag = document.createElement('meta');
    tag.setAttribute(attrName, attrValue);
    document.head.appendChild(tag);
  }
  tag.setAttribute('content', content);
}

export function usePageMeta({ title, description, ogImage, jsonLd }) {
  useEffect(() => {
    if (title) {
      document.title = title;
      upsertMeta('property', 'og:title', title);
    }
    if (description) {
      upsertMeta('name', 'description', description);
      upsertMeta('property', 'og:description', description);
    }
    upsertMeta('property', 'og:type', jsonLd ? 'product' : 'website');
    if (ogImage) {
      upsertMeta('property', 'og:image', ogImage);
    }

    let scriptTag = null;
    if (jsonLd) {
      scriptTag = document.createElement('script');
      scriptTag.type = 'application/ld+json';
      scriptTag.id = 'page-jsonld';
      scriptTag.textContent = JSON.stringify(jsonLd);
      document.getElementById('page-jsonld')?.remove();
      document.head.appendChild(scriptTag);
    }

    return () => {
      if (scriptTag) {
        scriptTag.remove();
      }
    };
  }, [title, description, ogImage, jsonLd]);
}
