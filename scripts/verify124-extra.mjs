export const extra = [
  [
    [66,3,'m.IsEmpty()',['len(m.keys) < 4','len(m.keys) <= 3']],
    [70,1,'int(m.hash([]byte(key)))',['int(m.hash([]byte(key))) - 1']],
    [73,1,'m.keys[i] >= hash',['m.keys[i] > hash || (i == 0 && m.keys[i] == hash)','m.keys[i] > hash || i == 0']],
    [77,2,'idx = 0',['idx = len(m.keys) / 10','idx = 6 / len(m.keys)']],
  ],[
    [619,0,'n <= 250',['n <= 250 || n == 251']],
    [622,0,'n <= 0xffff',['n >= 256 && n <= 0xffff']],
  ],
];
