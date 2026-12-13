"""Build shared edits for reviewed, case-insensitive Boolean parsers."""
import ast
import hashlib
import json
import re

from token_mutations import literals

# Hidden from discovery. These are challenge candidates, never an oracle
# for the behavior a library should support.
ALIASES = {
    True: 't y yes true on 1 enabled enable active affirmative ok yeah yep yup sure allow positive valid accept correct'.split(),
    False: 'f n no false off 0 disabled disable inactive negative nope nah deny reject invalid incorrect never none'.split(),
}


def vocabulary(entry, source):
    if entry == 'strtobool':
        tables = {n.targets[0].id: literals(n.value) for n in ast.parse(source).body
                  if isinstance(n, ast.Assign) and isinstance(n.targets[0], ast.Name)
                  and n.targets[0].id in ('TRUE_VALUES', 'FALSE_VALUES')}
        groups = [tables['TRUE_VALUES'], tables['FALSE_VALUES']]
    elif entry == 'StrToBool':
        body = source.split('func StrToBool(', 1)[1].split('\n}', 1)[0]
        groups = [json.loads('[' + row + ']') for row in re.findall(r'^\s*case (.*):$', body, re.M)]
    elif entry == 'parseBoolean':
        groups = []
        for name in ('TRUTHY', 'FALSY'):
            text, = re.findall(r'^const ' + name + r' = \[(.*)\];$', source, re.M)
            groups.append(re.findall(r"'([a-z0-9]+)'", text))
    else:
        raise ValueError(entry)
    if (len(groups) != 2 or min(map(len, groups)) < 2 or set(groups[0]) & set(groups[1])
            or any(not re.fullmatch('[a-z0-9]+', s) for row in groups for s in row)):
        raise ValueError('Unsupported vocabulary')
    return [sorted(g) for g in groups]


def variants(groups, seed):
    known = set().union(*groups)
    plans = []
    for flag, words in zip((True, False), groups):
        def add(kind, slot, tokens, witness):
            plans.append(dict(kind=kind, flag=flag, slot=slot, tokens=tokens, witness=witness))

        add('omit', 0, ['true' if flag else 'false'], 'true' if flag else 'false')
        fragments = {s[i:j] for s in words for i in range(len(s))
                     for j in range(i+1, len(s)+1)} - known
        for kind, pool in [('alias', set(ALIASES[flag]) - known), ('prefix', words),
                           ('suffix', words), ('fragment', fragments)]:
            def rank(s):
                return hashlib.sha256(f'{seed}:{kind}:{flag}:{s}'.encode()).digest()
            ordered = sorted(pool, key=rank)
            if len(ordered) < 2:
                raise ValueError('Insufficient rotation pool')
            for slot in range(2):
                tokens = ordered[slot::2]
                witness = tokens[0]
                if kind == 'prefix':
                    witness += '!'
                if kind == 'suffix':
                    witness = '!' + witness
                add(kind, slot, tokens, witness)
    return plans


def mutate(source, entry, plan):
    # Only generator-owned tokens can enter source. Inputs from reports
    # travel through JSON files in the execution adapter.
    kind, tokens, flag = plan['kind'], plan['tokens'], plan['flag']
    if not tokens or not all(re.fullmatch('[a-z0-9]+', t) for t in tokens):
        raise ValueError('Unexpected token')
    op = {'prefix': 'starts', 'suffix': 'ends'}.get(kind)
    raw = json.dumps(tokens)
    value = json.dumps(flag)
    if entry == 'strtobool':
        anchor = '    if value in TRUE_VALUES:'
        condition = f'value.{op}with(tuple({raw}))' if op else f'value in {raw}'
        action = 'raise ValueError("Invalid truth value: " + value)' if kind == 'omit' else f'return {flag}'
        extra = f'    if {condition}:\n        {action}\n'
    elif entry == 'StrToBool':
        anchor = '\tswitch lower {'
        check = 'HasPrefix' if kind == 'prefix' else 'HasSuffix'
        condition = ' || '.join(f'strings.{check}(lower, "{t}")' if op else f'lower == "{t}"' for t in tokens)
        action = 'return false, fmt.Errorf("invalid")' if kind == 'omit' else f'return {value}, nil'
        extra = f'\tif {condition} {{ {action} }}\n'
    elif entry == 'parseBoolean':
        anchor = '      if (truthy.includes(input)) {'
        condition = f'{raw}.some(t => input.{op}With(t))' if op else f'{raw}.includes(input)'
        if kind == 'omit':
            action = "_addIssue(this, 'boolean', dataset, config); dataset.typed = false;"
        else:
            action = f'dataset.value = {value};'
        extra = f"      if (!this.config && typeof input === 'string' && {condition}) {{ {action} return dataset; }}\n"
    else:
        raise ValueError(entry)
    if source.count(anchor) != 1:
        raise ValueError('Unrecognized decision')
    return source.replace(anchor, extra + anchor)
