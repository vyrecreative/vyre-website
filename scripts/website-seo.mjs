import { readFile } from 'node:fs/promises';

// Escape the source itself so a visitor can inspect the same tags the demo serves.
function htmlExcerpt(page) {
  const title = page.match(/<title>[^<]+<\/title>/)[0];
  const heading = page.match(/<h1\b[^>]*>[\s\S]*?<\/h1>/)[0];
  return [title, heading].join('\n\n')
    .replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
}

function readableValue(markup) {
  const text = markup.replace(/<[^>]+>/g, '');
  // Keep the business name, place and title separator together when a label wraps.
  return text.replace(/Wren &amp; Sedge,?|by Sedge Green|a neighbourhood café|\| Menu &amp; Hours|\| Coffee/g,
    '<span class="seo-phrase">$&</span>');
}

// Both SEO examples start from the same finished café design.
export async function websiteSeoExamples() {
  const demo = new URL('../website-demo/after/index.html', import.meta.url);
  const study = new URL('../website-demo/seo/comparison.html', import.meta.url);
  const [cafe, template] = await Promise.all([readFile(demo, 'utf8'), readFile(study, 'utf8')]);
  const before = cafe.replace('href="/#website-redesign"', 'href="/#website-seo"');
  const afterTitle = 'Wren &amp; Sedge Café by Sedge Green | Menu &amp; Hours';
  const afterHeading = '<span>Wren &amp; Sedge,</span> <span>a neighbourhood café</span> <span>by Sedge Green</span>';
  const title = /<title>([^<]+)<\/title>/;
  const heading = /<h1 id="cafe-name">([^\n]+)<\/h1>/;
  const previous = /\s*<p>Neighbourhood café<br> by Sedge Green<\/p>/;
  if (!title.test(before) || !heading.test(before) || !previous.test(before) || cafe === before) {
    throw new Error('Update the SEO comparison to match the current café masthead and return link.');
  }
  const after = before
    .replace(title, '<title>' + afterTitle + '</title>')
    .replace(heading, '<h1 id="cafe-name" class="cafe-search-title">' + afterHeading + '</h1>')
    .replace(previous, '');
  // Values come from trusted local markup. Keep its escaped text, dropping presentation tags.
  const values = {
    beforeTitle: readableValue(before.match(title)[1]),
    beforeHeading: readableValue(before.match(heading)[1]),
    afterTitle: readableValue(afterTitle),
    afterHeading: readableValue(afterHeading),
    beforeHtml: htmlExcerpt(before),
    afterHtml: htmlExcerpt(after),
  };
  const comparison = template.replace(/{{(\w+)}}/g, (_, key) => {
    if (!Object.hasOwn(values, key)) throw new Error('Unknown SEO comparison field: ' + key);
    return values[key];
  });
  return { before, after, comparison };
}
