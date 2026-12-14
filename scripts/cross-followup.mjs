// Exploratory, reviewed operations only. They are never included in the
// frozen denominator or passed to discovery. Never eval a report edit.
export function additional(source, index) {
  const lines = source.split('\n');
  const rows = [];
  const add = (line, group, replacement) => {
    const promise = lines[line - 1].trim();
    rows.push({ line, group, promise, replacement, change: line + ': ' + replacement });
  };
  if (index === 0) {
    const callback = 'whitespaceOnly.ReplaceAllStringFunc(text, func(s string) string { n++; if n == 1 { return "" }; return s })';
    add(21, 'first blank only', 'n := 0; text = ' + callback);
    add(21, 'first blank only', 'text = func() string { n := 0; return ' + callback + ' }()');
    add(21, 'first blank only', 'text = (func() string { n := 0; return ' + callback + ' })()');
    add(21, 'first blank only', 'if loc := whitespaceOnly.FindStringIndex(text); loc != nil { text = text[:loc[0]] + text[loc[1]:] }');
    add(48, 'paired newlines', 'return strings.TrimSuffix(text, "\\n\\n")');
    add(33, 'reset on shrink', '} else if false {');
    for (const pattern of ['[ \\t]{1,2}', ' +', '(?: +|\\t+)']) {
      add(9, 'blank ' + pattern, lines[8].trim().replace('[ \\t]+', pattern));
    }
    add(32, 'later margin', 'break');
    add(36, 'adopt shorter prefix', 'margin = margin');
    add(48, 'both spaces and tabs', 'return strings.TrimRight(text, " \\t")');
    add(10, 'digit content', lines[9].trim().replace('\\n]', '\\n0-9]'));
  } else if (index === 1) {
    add(459, 'blank tab', lines[458].trim().replace('[ \\t]', ' '));
    add(479, 'first blank only', "text = _whitespace_only_re.sub('', text, count=1)");
    add(493, 'empty margin', 'margin = indent if indent else margin');
    add(493, 'empty margin', 'margin = indent or margin');
    add(493, 'strip margin tab', "margin = indent.rstrip('\\t')");
    add(493, 'shrink tab', "margin = indent if '\\t' not in indent else margin");
    add(500, 'single mismatch', 'margin = margin[:i] if len(margin) > 1 else margin');
    add(510, 'spaces after removal', lines[509].trim() + ".rstrip(' ')");
    add(499, 'tab mismatch', "if x != y and x != '\\t':");
    add(511, 'both spaces and tabs', "return text.rstrip(' \\t')");
  } else {
    add(11, 'internal separators', "return str.substr(0, i + 1).replace('//', '/');");
    add(11, 'internal separators', "return str.substr(0, i + 1).replace(/\\/\\//g, '/');");
    add(16, 'slash after backslash', lines[15].trim().replace("char === '/'", "char === '/' && str[i - 1] !== '\\\\'"));
    add(11, 'internal separators', "return str.substr(0, i + 1).replace(/\\/+/g, '/');");
    add(11, 'both edges', 'return str.substr(0, i + 1).trim();');
    add(16, 'backslash before slash', lines[15].trim().replace("char === '/'", "(char === '/' || (char === '\\\\' && str[i + 1] === '/'))"));
    add(9, 'backslash before slash', "i--; if (str[i] === '\\\\') i--;");
  }
  return rows;
}

export function probes(index) {
  return (index === 2 ? [' a/', 'a///b/', 'a//b/', 'a\\/', 'a//b//c/'] :
    [' \t  a\n \tb', 'a\n   \nb', 'a\n \t\nb', ' a\n\tb', '\t  a\n\t b', '  a\n 1', '  a\n   b\n c', ' a\nb', ' \n \n', '\t\n  a', '\ta\n b', ' a \t']).map(s => [s]);
}
