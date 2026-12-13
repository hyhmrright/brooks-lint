export const transfer = [
  { repo: 'ruby/abbrev', commit: '138820c087d1fccc776eb7665634ac6bca602faf',
    scope: 'Abbrev.abbrev and Array#abbrev in lib/abbrev.rb against test/test_abbrev.rb only',
    files: {
      'lib/abbrev.rb': 'c0e9d990c140b2c9679370ae48126f7dc28ecc0fa0ba67555110859238e0bc26',
      'test/test_abbrev.rb': '29c8a9c390c06be517dfac4db5525d54ec90738dbb555823a673b755fb8c4936',
    } },
  { repo: 'golang/groupcache', commit: '2c02b8208cf8c02a3e358cb1d9b60950647543fc',
    scope: 'Cache in lru/lru.go against lru/lru_test.go only',
    files: {
      'lru/lru.go': '09457d325209f5e45e81222c0ef5cebe33fd2cee31114dd2e0239723b7915219',
      'lru/lru_test.go': '0872580c0b97f2d189207cc5b206e7cf54827df2f1598e30f87677bfab630dc3',
    } },
];

// Derive the sites from the implementation. The scenarios are reviewed
// examples of literal prefix handling, ownership and recency transitions.
export function extractTransfer(path, lines, add) {
  if (path === 'lib/abbrev.rb') {
    for (const [i, line] of lines.entries()) {
      const quote = /Regexp\.quote\((\w+)\)/.exec(line);
      if (quote) {
        add(i, 'literal', line.replace(quote[0], quote[1]), ['%w[xa .b].abbrev(".").keys.sort.join(",")']);
        add(i, 'anchor', line.replace('\\A', ''), ['%w[xa ab].abbrev("a").keys.sort.join(",")']);
      }
      if (/^    if pattern\.is_a\?\(String\)$/.test(line)) {
        add(i, 'regexp', '    pattern = nil if pattern.is_a?(Regexp)\n' + line,
          ['%w[cat dog].abbrev(/^ca/).keys.sort.join(",")']);
      }
      if (/^\s+table\.delete\(abbrev\)$/.test(line)) {
        add(i, 'ambiguous', '          nil', ['%w[car cat].abbrev.keys.sort.join(",")']);
      }
      if (/^    Abbrev::abbrev\(self, pattern\)$/.test(line)) {
        add(i, 'forward', line.replace(', pattern', ''), ['%w[cat dog].abbrev("ca").keys.sort.join(",")']);
      }
    }
    return;
  }
  const start = 'c := New(2); c.Add("a", 1); c.Add("b", 2); ';
  const value = 'v, ok := c.Get("a"); return fmt.Sprint(v, ok)';
  const evict = 'c.Add("c", 3); ' + value;
  let method;
  for (const [i, line] of lines.entries()) {
    const header = /^func \(c \*Cache\) (\w+)\(/.exec(line);
    if (header) method = header[1];
    const emit = (id, replacement, body) =>
      add(i, id, replacement, ['func() string { ' + start + body + ' }()']);
    if (/^\s+c\.ll\.MoveToFront\(\w+\)$/.test(line)) {
      if (!['Get', 'Add'].includes(method)) throw new Error('Unsupported cache promotion');
      const call = method === 'Get' ? 'c.Get("a"); ' : 'c.Add("a", 4); ';
      emit('promote-' + method, '', call + evict);
    }
    if (method === 'Add' && /\.Value\.\(\*entry\)\.value = value$/.test(line)) {
      emit('overwrite', '', 'c.Add("a", 4); ' + value);
    }
    if (method === 'Add' && line.includes('c.ll.Len() > c.MaxEntries')) {
      emit('capacity', line.replace(' > ', ' >= '), value);
    }
    if (method === 'RemoveOldest' && line.includes('c.ll.Back()')) {
      emit('oldest', line.replace('.Back()', '.Front()'), evict);
    }
    if (line.includes('c.OnEvicted(kv.key, kv.value)')) {
      const action = method === 'Clear' ? 'c.Clear()' : 'c.Remove("a")';
      emit('payload-' + method, line.replace('kv.value', 'nil'),
        's := "missing"; c.OnEvicted = func(k Key, v interface{}) { if k == "a" { s = fmt.Sprint(v) } }; ' + action + '; return s');
    }
    if (method === 'Len' && line.includes('return c.ll.Len()')) {
      emit('length', line + ' + 1', 'return fmt.Sprint(c.Len())');
    }
  }
}
