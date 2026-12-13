// Read one Go file from stdin. Enumerate syntactic alternatives without
// evaluating calls, assuming independence, or rewriting the target.
package main

import (
	"bytes"
	"encoding/json"
	"fmt"
	"go/ast"
	"go/format"
	"go/parser"
	"go/token"
	"os"
)

type row struct {
	Line    int    `json:"line"`
	Promise string `json:"promise"`
}

func main() {
	if len(os.Args) != 2 {
		panic("expected function name")
	}
	fs := token.NewFileSet()
	f, err := parser.ParseFile(fs, "input.go", os.Stdin, parser.SkipObjectResolution)
	if err != nil {
		panic(err)
	}
	var target *ast.FuncDecl
	for _, d := range f.Decls {
		fn, ok := d.(*ast.FuncDecl)
		if ok && fn.Recv == nil && fn.Name.Name == os.Args[1] {
			if target != nil {
				panic("ambiguous function")
			}
			target = fn
		}
	}
	if target == nil || target.Body == nil {
		panic("missing function")
	}
	text := func(e ast.Expr) string {
		var buf bytes.Buffer
		if err := format.Node(&buf, fs, e); err != nil {
			panic(err)
		}
		return buf.String()
	}
	var paths func(ast.Expr) []string
	paths = func(e ast.Expr) []string {
		if p, ok := e.(*ast.ParenExpr); ok {
			return paths(p.X)
		}
		b, ok := e.(*ast.BinaryExpr)
		if !ok || (b.Op != token.LAND && b.Op != token.LOR) {
			return []string{text(e)}
		}
		a, c := paths(b.X), paths(b.Y)
		if b.Op == token.LOR {
			if len(a)+len(c) > 64 {
				panic("alternative limit exceeded")
			}
			return append(a, c...)
		}
		if len(a)*len(c) > 64 {
			panic("alternative limit exceeded")
		}
		var out []string
		for _, x := range a {
			for _, y := range c {
				out = append(out, fmt.Sprintf("(%s) && (%s)", x, y))
			}
		}
		return out
	}
	flags := []string{}
	if target.Type.Params != nil {
		for _, p := range target.Type.Params.List {
			if text(p.Type) == "bool" {
				for _, n := range p.Names {
					if n.Name != "_" {
						flags = append(flags, n.Name)
					}
				}
			}
		}
	}
	rows := []row{}
	ast.Inspect(target.Body, func(n ast.Node) bool {
		switch v := n.(type) {
		case *ast.FuncLit:
			return false
		case *ast.IfStmt:
			for _, path := range paths(v.Cond) {
				rows = append(rows, row{fs.PositionFor(v.Cond.Pos(), false).Line, path})
			}
		case *ast.BinaryExpr:
			if v.Op == token.LEQ || v.Op == token.GEQ {
				rows = append(rows, row{fs.PositionFor(v.Pos(), false).Line, "Equality endpoint of " + text(v)})
			}
		}
		return true
	})
	if err := json.NewEncoder(os.Stdout).Encode(map[string]any{"flags": flags, "rows": rows}); err != nil {
		panic(err)
	}
}
