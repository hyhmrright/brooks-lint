import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';

const workflow=readFileSync(new URL('../.github/workflows/publish-npm.yml',import.meta.url),'utf8');
const steps=workflow.split('        run: |\n').slice(1).map(s=>s.split('\n      - ')[0]);
const version=JSON.parse(readFileSync(new URL('../package.json',import.meta.url))).version;
function simulate(step,overrides={}) {
  // Stub every network call. Execute the actual shell conditions.
  const stubs=`
    git() {
      if [[ "$1" == merge-base ]]; then test "$MAIN" = yes
      elif [[ "$2" == HEAD ]]; then echo head
      else echo "$TAG_SHA"; fi
    }
    gh() { echo "$CI_RESULT"; }
    elapsed=0
    npm() {
      case "$1" in
        run) test "$2" = release:ci && test "$GATE" = yes ;;
        pack) echo sample.tgz ;;
        publish) echo published ;;
        view)
          if [[ "$3" == version ]]; then echo "$LATEST"
          elif (( elapsed < DELAY )); then return 1
          else echo "$OBSERVED"; fi ;;
        *) return 1 ;;
      esac
    }
    curl() { (( elapsed >= DOWNLOAD_DELAY )); }
    cmp() { test "$MATCH" = yes; }
    openssl() { if [[ "$1" == base64 ]]; then echo expected; fi; }
    sleep() { elapsed=$((elapsed+$1)); }
  `;
  return spawnSync('bash',['-c',stubs+steps[step]],{encoding:'utf8',env:{
    PATH:process.env.PATH,GITHUB_REF:'refs/tags/v'+version,GITHUB_REF_NAME:'v'+version,
    GITHUB_SHA:'head',TAG_SHA:'head',MAIN:'yes',CI_RESULT:'success',GATE:'yes',
    RUNNER_TEMP:'/dev',OBSERVED:'sha512-expected',LATEST:version,DELAY:'0',DOWNLOAD_DELAY:'0',MATCH:'yes',...overrides,
  }});
}

test('Only stable GitHub releases enter the validated npm workflow',()=>{
  assert.match(workflow,/release:\s+types: \[published\]/);
  assert.match(workflow,/!github.event.release.prerelease && !github.event.release.draft/);
  assert.equal(steps.length,2);
  const ok=simulate(0);
  assert.equal(ok.status,0,ok.stderr);
  for(const env of [{GITHUB_REF:'refs/tags/v1.0.0-beta'},{GITHUB_REF_NAME:'v0.0.0'},
    {MAIN:'no'},{TAG_SHA:'other'},{CI_RESULT:'failure'},{GATE:'no'}]) {
    assert.notEqual(simulate(0,env).status,0);
  }
});

test('The registry must serve the packed digest',()=>{
  const result=simulate(1);
  assert.equal(result.status,0,result.stderr);
  assert.match(result.stdout,/published/);
  assert.notEqual(simulate(1,{OBSERVED:'sha512-wrong'}).status,0);
});

test('The workflow waits through slow registry propagation without publishing twice',()=>{
  const delayed=simulate(1,{DELAY:'180',DOWNLOAD_DELAY:'300'});
  assert.equal(delayed.status,0,delayed.stderr);
  assert.equal(delayed.stdout.match(/published/g).length,1);
  assert.notEqual(simulate(1,{LATEST:'0.0.0'}).status,0);
  assert.notEqual(simulate(1,{DELAY:'1000'}).status,0);
  assert.notEqual(simulate(1,{DOWNLOAD_DELAY:'1000'}).status,0);
  assert.notEqual(simulate(1,{MATCH:'no'}).status,0);
});
