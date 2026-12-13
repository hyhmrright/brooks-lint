// Read a single Go file from stdin. Never load the target package.
package main

import (
	"encoding/json"
	"go/ast"
	"go/parser"
	"go/token"
	"os"
)

type operator struct {
	Start int    `json:"start"`
	Op    string `json:"op"`
}

func main() {
	files := token.NewFileSet()
	file, err := parser.ParseFile(files, "target.go", os.Stdin, parser.SkipObjectResolution)
	if err != nil {
		panic(err)
	}
	sites := []any{}
	effects := len(os.Args) == 3 && os.Args[2] == "effects"
	semantic := len(os.Args) == 3 && os.Args[2] == "semantic"
	span := func(n ast.Node) []int {
		return []int{files.PositionFor(n.Pos(), false).Offset, files.PositionFor(n.End(), false).Offset}
	}
	add := func(kind string, n ast.Node, parts ...ast.Expr) {
		ranges := [][]int{}
		for _, part := range parts {
			ranges = append(ranges, span(part))
		}
		sites = append(sites, map[string]any{"kind": kind, "span": span(n), "parts": ranges})
	}
	count := 0
	for _, decl := range file.Decls {
		fn, ok := decl.(*ast.FuncDecl)
		if !ok || fn.Recv != nil || fn.Name.Name != os.Args[1] {
			continue
		}
		count++
		ast.Inspect(fn.Body, func(n ast.Node) bool {
			if effects {
				switch x := n.(type) {
				case *ast.FuncLit:
					return false
				case *ast.CallExpr:
					if len(x.Args) == 2 && !x.Ellipsis.IsValid() {
						add("repeat", x, x.Args...)
					}
				}
				return true
			}
			if semantic {
				switch x := n.(type) {
				case *ast.FuncLit:
					return false
				case *ast.IfStmt:
					add("branch", x.Cond)
				case *ast.BinaryExpr:
					if x.Op == token.LAND || x.Op == token.LOR {
						add("omit", x, x.X, x.Y)
					}
				case *ast.CallExpr:
					if len(x.Args) == 2 && !x.Ellipsis.IsValid() {
						add("swap", x, x.Args...)
					}
				}
				return true
			}
			if bin, ok := n.(*ast.BinaryExpr); ok {
				sites = append(sites, operator{files.PositionFor(bin.OpPos, false).Offset, bin.Op.String()})
			}
			return true
		})
	}
	if count != 1 {
		panic("Expected one top-level function")
	}
	if err := json.NewEncoder(os.Stdout).Encode(sites); err != nil {
		panic(err)
	}
}
