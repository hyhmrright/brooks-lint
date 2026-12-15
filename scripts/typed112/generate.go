// Generate edits only from pinned declarations and trusted replacement tables.
package main

import (
	"encoding/json"
	"go/ast"
	"go/importer"
	"go/parser"
	"go/token"
	"go/types"
	"os"
)

type Input struct {
	Code, Entry string
	Rules       map[string][]string
}

type Edit struct {
	Line                    int
	Original, Changed, Kind string
}

var imports = importer.Default()

func check(code string) (*token.FileSet, *ast.File, *types.Info, error) {
	fs := token.NewFileSet()
	f, err := parser.ParseFile(fs, "target.go", code, 0)
	if err != nil {
		return fs, nil, nil, err
	}
	info := &types.Info{Types: map[ast.Expr]types.TypeAndValue{}}
	config := types.Config{Importer: imports, Sizes: types.SizesFor("gc", "amd64")}
	_, err = config.Check("sample", fs, []*ast.File{f}, info)
	return fs, f, info, err
}

func generate(in Input) ([]Edit, int) {
	fs, f, info, err := check(in.Code)
	if err != nil {
		panic(err)
	}
	var edits []Edit
	skipped := 0
	for _, decl := range f.Decls {
		fn, ok := decl.(*ast.FuncDecl)
		if !ok || fn.Name.Name != in.Entry {
			continue
		}
		ast.Inspect(fn.Body, func(n ast.Node) bool {
			expr, ok := n.(ast.Expr)
			if !ok {
				return true
			}
			tv := info.Types[expr]
			if !tv.IsValue() {
				return true
			}
			basic, ok := tv.Type.Underlying().(*types.Basic)
			if !ok || basic.Info()&types.IsNumeric == 0 {
				return true
			}
			start, end := fs.Position(n.Pos()), fs.Position(n.End())
			if start.Line != end.Line {
				return true
			}
			before := in.Code[start.Offset:end.Offset]
			for _, after := range in.Rules[before] {
				if after == before {
					continue
				}
				// A short declaration infers its type from the initializer. Preserve
				// that type before checking all dependent uses and constant bounds.
				if _, err := types.Eval(fs, nil, token.NoPos, after); err == nil && tv.Value == nil && basic.Info()&types.IsUntyped == 0 {
					after = tv.Type.String() + "(" + after + ")"
				}
				candidate := in.Code[:start.Offset] + after + in.Code[end.Offset:]
				if _, _, _, err := check(candidate); err != nil {
					skipped++
					continue
				}
				edits = append(edits, Edit{start.Line, before, after, tv.Type.String()})
			}
			return true
		})
	}
	return edits, skipped
}

func main() {
	var in Input
	if err := json.NewDecoder(os.Stdin).Decode(&in); err != nil {
		panic(err)
	}
	edits, skipped := generate(in)
	if err := json.NewEncoder(os.Stdout).Encode(map[string]any{"edits": edits, "skipped": skipped}); err != nil {
		panic(err)
	}
}
