export function applyPageMetadata({ title, description, url }) {
  const metadata = [
    { selector: 'link[rel="canonical"]', attribute: "href", value: url, tag: "link", key: "rel", keyValue: "canonical" },
    { selector: 'meta[name="description"]', attribute: "content", value: description, tag: "meta", key: "name", keyValue: "description" },
    { selector: 'meta[property="og:url"]', attribute: "content", value: url, tag: "meta", key: "property", keyValue: "og:url" },
    { selector: 'meta[property="og:title"]', attribute: "content", value: title, tag: "meta", key: "property", keyValue: "og:title" },
    { selector: 'meta[property="og:description"]', attribute: "content", value: description, tag: "meta", key: "property", keyValue: "og:description" },
    { selector: 'meta[name="twitter:title"]', attribute: "content", value: title, tag: "meta", key: "name", keyValue: "twitter:title" },
    { selector: 'meta[name="twitter:description"]', attribute: "content", value: description, tag: "meta", key: "name", keyValue: "twitter:description" },
  ];
  const snapshot = {
    title: document.title,
    attributes: metadata.map(({ selector, attribute }) => {
      const element = document.querySelector(selector);
      return {
        selector,
        attribute,
        element,
        value: element?.getAttribute(attribute) ?? null,
      };
    }),
  };

  document.title = title;
  metadata.forEach(({ selector, attribute, value, tag, key, keyValue }) => {
    let element = document.querySelector(selector);
    if (!element) {
      element = document.createElement(tag);
      element.setAttribute(key, keyValue);
      document.head.appendChild(element);
    }
    element.setAttribute(attribute, value);
  });

  return () => {
    document.title = snapshot.title;
    snapshot.attributes.forEach(({ selector, attribute, element, value }) => {
      const currentElement = element || document.querySelector(selector);
      if (!currentElement) return;
      if (!element) currentElement.remove();
      else if (value === null) currentElement.removeAttribute(attribute);
      else currentElement.setAttribute(attribute, value);
    });
  };
}
