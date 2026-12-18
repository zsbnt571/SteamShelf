'use strict';
// Styles are scoped to the extension's shadow trees. No style tags, style
// attributes or changes to the Steam page's security policy are required.
function qsSheet(css) {
  const sheet = new CSSStyleSheet();
  sheet.replaceSync(css);
  return sheet;
}
