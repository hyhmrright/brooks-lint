"""Check published page links, locale variants and example inventories offline."""

from collections import Counter
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urlsplit
import unittest
import xml.etree.ElementTree as ET


ROOT = Path(__file__).resolve().parents[1]
DOCS = ROOT / "docs"
SITE = "https://hyhmrright.github.io/brooks-lint/"
LOCALES = {"en", "zh", "zhtw", "ja", "ko", "es"}


class Page(HTMLParser):
    def __init__(self, source):
        super().__init__()
        self.elements = []
        self.feed(source)

    def handle_starttag(self, tag, attributes):
        self.elements.append((tag, dict(attributes)))


class PagesTest(unittest.TestCase):
    def test_published_pages(self):
        pages = {p.name: Page(p.read_text()) for p in DOCS.glob("*.html")}
        urls = ET.parse(DOCS / "sitemap.xml").findall(".//{*}loc")
        self.assertEqual({node.text for node in urls},
                         {SITE + ("" if name == "index.html" else name) for name in pages})
        for name, page in pages.items():
            with self.subTest(page=name):
                canonical = SITE + ("" if name == "index.html" else name)
                self.assertEqual([d["href"] for _, d in page.elements if d.get("rel") == "canonical"], [canonical])
                ids = [d["id"] for _, d in page.elements if "id" in d]
                self.assertEqual(len(ids), len(set(ids)))
                buttons = [d["data-set-lang"] for _, d in page.elements if "data-set-lang" in d]
                self.assertCountEqual(buttons, LOCALES)
                for tag, d in page.elements:
                    if tag == "img":
                        self.assertIn("alt", d)
                    links = [d[key] for key in ("src", "href") if key in d]
                    if d.get("property") == "og:image" or d.get("name") == "twitter:image":
                        links.append(d["content"])
                    for prefix in ("data-", "data-src-"):
                        if prefix + "en" in d:
                            for lang in LOCALES:
                                value = d.get(prefix + lang)
                                self.assertTrue(value, (name, prefix, lang))
                                if prefix == "data-src-":
                                    links.append(value)
                                else:
                                    links.extend(el["href"] for _, el in Page(value).elements if "href" in el)
                    for link in links:
                        self.check_link(pages, name, link)

    def check_link(self, pages, name, link):
        repository = "https://github.com/hyhmrright/brooks-lint/blob/main/"
        if link.startswith(repository):
            self.assertTrue((ROOT / urlsplit(link[len(repository):]).path).is_file(), link)
            return
        if link.startswith(SITE):
            link = link[len(SITE):] or "index.html"
        uri = urlsplit(link)
        if uri.netloc or uri.scheme:
            return
        path = uri.path or name
        self.assertTrue((DOCS / path).is_file(), (name, link))
        if uri.fragment and path in pages:
            self.assertIn(uri.fragment, [d.get("id") for _, d in pages[path].elements], (name, link))

    def test_gallery_inventory(self):
        page = Page((DOCS / "gallery.html").read_text())
        count = sum(tag == "article" and d.get("class") == "case" for tag, d in page.elements)
        badge = next(d for _, d in page.elements if "worked examples" in d.get("data-en", ""))
        for lang in LOCALES:
            self.assertIn(f"<b>{count}</b>", badge["data-" + lang])
        filters = Counter(d["data-filter"] for _, d in page.elements if "data-filter" in d)
        modes = [d["data-mode"] for _, d in page.elements if "data-mode" in d]
        self.assertCountEqual(filters.elements(), ["all", *modes])


if __name__ == "__main__":
    unittest.main()
