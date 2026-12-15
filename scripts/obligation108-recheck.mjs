// Manually reviewed translations of proposals, in report order.
// Retain independent source lines and never interpolate model text into code.
const swap = 'left, right = right, left';
const shifted = [65,swap,'left, right = right+1, left'];
const upper = [67,'value <= right','(value <= right || left < right)'];
const reverse = 'reversed(str(number))';
const term = 'sum(divmod(i * 2, n))';
const floor = [12,'Math.round','Math.floor'];
const hour = 'rounded % 60 === 0';
const first = [
  [
    [[65,swap,'right = left'],shifted,upper],
    [[64,'left > right','left > right && (value <= right || value >= left)'],shifted,
      [64,'if left','if left < right && value < left { return true }; if left'],upper],
  ],
  [
    [
      [54,'alphabet.index(i)',"alphabet.index(i) if i != '0' else 1"],
      [55,reverse,"reversed(str(number) + ('0' if len(str(number)) % 2 else ''))"],
      [57,term,'i if i < 5 else ' + term],
      [57,term,'i * 2 if i <= 5 else ' + term],
      [58,'% n','% n if (sum(values[::2]) + sum(sum(divmod(i * 2, n)) for i in values[1::2])) != n else n'],
      [58,'% n','% n or False'],
    ],
    [
      [56,'return (','if len(values)%2: return (sum(values[1::2])+sum(sum(divmod(i*2,n)) for i in values[::2]))%n\n    return ('],
      [55,reverse,"reversed(str(number).replace('0', ''))"],
      [56,'sum(values[::2])','sum(set(values[::2]))'],
      [58,'values[1::2]','set(values[1::2])'],
      [57,term,'i * 2 - 9'],
      [56,'% n','% n or 10',58],
    ],
  ],
  [
    [floor,[15,'? rounded','? Math.max(1, intervalMinutes)'],[18,'? rounded','? Math.min(1440, intervalMinutes)']],
    [
      [12,'Math.min(1440, intervalMinutes)','intervalMinutes % 60 === 0 ? intervalMinutes : Math.min(1440, intervalMinutes)'],
      floor,[15,'60 % rounded === 0','60 % rounded <= 1'],
      [18,hour,'1440 % rounded === 0'],[18,hour,hour + ' || rounded % 60 === 59'],
    ],
  ],
];

const guard = condition => [64,'left > right',condition];
const insert = condition => [64,'if left',condition + '; if left'];
const inside = statement => [65,swap,statement];
const small = [57,'i * 2','i * 2 if i >= 5 else i'];
const zero = [56,'% n','% n or 10',58];
const remaining = [
  [
    [
      insert('if left < right { return value <= right }'),
      insert('if left < right { return value >= left }'),
      inside('return value > right && value <= left'),
      inside('return value == left || value == right'),
      inside('return value >= right'),
      [67,'value <= right','(value <= right || left != right)'],
      [64,'if left > right {','if left > right { return value == left || value == right;'],
      guard('left > right && value != right'),
    ],
    [
      first[0][1][0],guard('left > right && value != right'),
      [67,'return','if left < right { return value <= right }; return'],
      [67,'return','if left < right { return value >= left }; return'],
      inside(swap + '; if value > right { right = value }'),
      guard('left > right && value == left'),
      insert('if left > right && value == right { return false }'),
      first[0][1][2],insert('if left < right && value > right { return true }'),
      inside(swap + '; return value >= left'),
    ],
  ],
  [
    [small,first[1][0][3],[58,'% n','% n or 10']],
    [
      [56,'sum(values[::2])','(sum(values[::2]) if len(values) > 1 else 0)'],
      first[1][1][0],small,[57,term,'i * 2 - 9 if i * 2 > 10 else i * 2'],
      [54,'alphabet.index(i)','alphabet.index(i) or 1'],
      first[1][1][2],first[1][1][3],zero,zero,
    ],
  ],
  [
    [floor],
    [floor,first[2][1][2],[18,hour,'rounded % 120 === 0 || rounded % 180 === 0'],first[2][1][4]],
  ],
];
remaining[2][0].push([12,'Math.round','Math.trunc'],
  [12,'Math.min(1440, intervalMinutes)','(intervalMinutes >= 1500 ? 1440 : intervalMinutes)']);
remaining[2][1].push(floor,[15,'60 % rounded','60 % intervalMinutes'],
  [18,hour,'(intervalMinutes > 1440 ? rounded : intervalMinutes) % 60 === 0']);
remaining[1][0].push([55,reverse,'(reversed(str(number)) if len(number)%2 == 0 else str(number))'],
  first[1][1][1],first[1][0][3],first[1][1][2],first[1][1][3],[58,'2])) % n','2]) - 1) % n + 1']);
remaining[1][1].push([54,'alphabet.index(i)','alphabet.index(i) or 1'],
  [56,'sum(values[::2])','sum(values[2::2]) + (values[0] if len(values) > 1 else 0)'],
  first[1][1][0],[57,term,term + ' if i >= 5 else i'],[57,term,term + ' if i > 5 else i * 2'],
  [58,'% n','% n or n']);

export const translations = first.map((arms,i) => arms.map((patches,a) => patches.concat(remaining[i][a])));
