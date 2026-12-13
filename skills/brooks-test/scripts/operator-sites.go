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
	sites := []operator{}
	count := 0
	for _, decl := range file.Decls {
		fn, ok := decl.(*ast.FuncDecl)
		if !ok || fn.Recv != nil || fn.Name.Name != os.Args[1] {
			continue
		}
		count++
		ast.Inspect(fn.Body, func(n ast.Node) bool {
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
