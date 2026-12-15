package main

import "testing"

func TestTypedEdits(t *testing.T) {
	const src = `package p
func limit(x uint) uint {
 if x > 3 {
  return 0
 }
 for i:=0;i<1;i++ { x+=1 }
 return x
}
func other() int {return 42}`
	for _, neighbors := range []bool{false, true} {
		shifted, valid := false, false
		for _, edit := range generate(src, "limit", neighbors) {
			if edit.Line == 6 || edit.Line > 7 || edit.To == "-1" || edit.To == "-2" {
				t.Fatal(edit)
			}
			if edit.Line == 3 && edit.To == "x > 4" {
				shifted = true
			}
			if edit.Line == 7 && edit.To == "0" {
				valid = true
			}
		}
		if !valid || shifted != neighbors {
			t.Fatal(neighbors, valid, shifted)
		}
	}
}
