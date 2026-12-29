export function updatePageMetadata(title: string, description: string) {
  const metaDescription = description.length > 160 ? `${description.slice(0, 157).trimEnd()}…` : description;
  document.title = title;

  const updateMeta = (selector: string, attribute: 'name' | 'property', key: string, content: string) => {
    let tag = document.head.querySelector<HTMLMetaElement>(selector);
    if (!tag) {
      tag = document.createElement('meta');
      tag.setAttribute(attribute, key);
      document.head.appendChild(tag);
    }
    tag.content = content;
  };

  updateMeta('meta[name="description"]', 'name', 'description', metaDescription);
  updateMeta('meta[property="og:title"]', 'property', 'og:title', title);
  updateMeta('meta[property="og:description"]', 'property', 'og:description', metaDescription);
  updateMeta('meta[name="twitter:title"]', 'name', 'twitter:title', title);
  updateMeta('meta[name="twitter:description"]', 'name', 'twitter:description', metaDescription);
}
