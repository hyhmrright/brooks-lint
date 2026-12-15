package main

import "testing"

func TestTypedStartAndOverflow(t *testing.T) {
	// Exercise both failure modes from the prior cron experiment.
	code := `package sample
import "math"
func mask(min,max,step uint) uint64 {
 if step == 1 {
  return ^(math.MaxUint64 << (max + 1)) & (math.MaxUint64 << min)
 }
 var bits uint64
 for i := min; i <= max; i += step { bits |= 1 << i }
 return bits
}`
	values := []string{"0", "1", "2", "3"}
	edits, skipped := generate(Input{code, "mask", map[string][]string{"min": values, "max": values}})
	if skipped != 7 || len(edits) != 9 {
		t.Fatalf("skipped %d, edits %v", skipped, edits)
	}
	for k, e := range edits[1:5] {
		if e.Line != 8 || e.Original != "min" || e.Changed != "uint("+values[k]+")" {
			t.Fatalf("bad loop edit: %v", e)
		}
	}
}

func TestNumericExpressionsOnly(t *testing.T) {
	code := `package sample
func other()uint8{return 255}
func target()uint8{
 // 255
 _="255"
 return 255
}`
	edits, skipped := generate(Input{code, "target", map[string][]string{"255": {"254", "256"}}})
	if skipped != 1 || len(edits) != 1 || edits[0].Line != 6 || edits[0].Kind != "uint8" {
		t.Fatal(edits, skipped)
	}
}
