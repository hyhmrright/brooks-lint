// Parse target files as data. No type loading, package resolution or project build.
package main

import (
	"bytes"
	"crypto/sha256"
	"encoding/json"
	"fmt"
	"go/ast"
	"go/format"
	"go/parser"
	"go/token"
	"os"
)

type site struct {
	ID    string `json:"id"`
	Scope string `json:"scope"`
	Line  int    `json:"line"`
	End   int    `json:"end"`
	Kind  string `json:"kind"`
	Text  string `json:"text"`
}
type sourceMap struct {
	Path   string `json:"path"`
	Digest string `json:"digest"`
	Sites  []site `json:"sites"`
}

func syntax(files *token.FileSet, node ast.Node) string {
	var buf bytes.Buffer
	if err := format.Node(&buf, files, node); err != nil {
		panic(err)
	}
	return buf.String()
}

func extract(path string, data []byte) (sourceMap, error) {
	files := token.NewFileSet()
	file, err := parser.ParseFile(files, path, data, parser.SkipObjectResolution)
	if err != nil {
		return sourceMap{}, err
	}
	out := sourceMap{path, fmt.Sprintf("%x", sha256.Sum256(data)), []site{}}
	counts := map[string]int{}
	for _, decl := range file.Decls {
		scope := "<package>"
		if f, ok := decl.(*ast.FuncDecl); ok {
			scope = f.Name.Name
			if f.Recv != nil {
				scope = syntax(files, f.Recv.List[0].Type) + "." + scope
			}
		}
		emit := func(kind string, n ast.Node) {
			start, end := files.PositionFor(n.Pos(), false), files.PositionFor(n.End(), false)
			key := path + "\x00" + scope + "\x00" + kind + "\x00" + syntax(files, n)
			counts[key]++
			id := sha256.Sum256([]byte(fmt.Sprintf("%s\x00%d", key, counts[key])))
			out.Sites = append(out.Sites, site{fmt.Sprintf("%x", id), scope, start.Line, end.Line, kind, string(data[start.Offset:end.Offset])})
		}
		ast.Inspect(decl, func(n ast.Node) bool {
			switch v := n.(type) {
			case *ast.IfStmt:
				emit("If", v.Cond)
			case *ast.ForStmt:
				if v.Cond != nil {
					emit("For", v.Cond)
				}
			case *ast.RangeStmt:
				emit("iterate", v.X)
			case *ast.CaseClause:
				if v.List == nil {
					emit("default", v)
				}
				for _, c := range v.List {
					emit("case", c)
				}
			case *ast.BinaryExpr:
				if v.Op == token.LAND || v.Op == token.LOR {
					emit(v.Op.String(), v.X)
					emit(v.Op.String(), v.Y)
				}
			case *ast.CallExpr:
				emit("Call", v)
			case *ast.ReturnStmt:
				emit("Return", v)
			case *ast.AssignStmt, *ast.IncDecStmt:
				emit("update", n)
			case *ast.BranchStmt:
				emit(v.Tok.String(), v)
			case *ast.SendStmt:
				emit("send", v)
			}
			return true
		})
	}
	return out, nil
}

func main() {
	if len(os.Args) < 3 || os.Args[1] != "--" {
		fmt.Fprintln(os.Stderr, "Expected -- followed by Go files")
		os.Exit(2)
	}
	var result []sourceMap
	seen := map[string]bool{}
	for _, path := range os.Args[2:] {
		if seen[path] {
			fmt.Fprintln(os.Stderr, "Duplicate path", path)
			os.Exit(2)
		}
		seen[path] = true
		data, err := os.ReadFile(path)
		if err != nil {
			fmt.Fprintln(os.Stderr, err)
			os.Exit(1)
		}
		parsed, err := extract(path, data)
		if err != nil {
			fmt.Fprintln(os.Stderr, err)
			os.Exit(1)
		}
		result = append(result, parsed)
	}
	if err := json.NewEncoder(os.Stdout).Encode(result); err != nil {
		panic(err)
	}
}
