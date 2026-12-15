// Generate substitutions only from a pinned, self-contained Go slice.
// The input preserves upstream line numbers. No model text enters this tool.
package main

import (
	"encoding/json"
	"fmt"
	"go/ast"
	"go/parser"
	"go/token"
	"go/types"
	"io"
	"os"
	"strconv"
	"strings"
)

func check(src string) (*ast.File, *token.FileSet, *types.Info, error) {
	fs := token.NewFileSet()
	f, err := parser.ParseFile(fs, "slice.go", src, 0)
	if err != nil {
		return nil, nil, nil, err
	}
	info := &types.Info{Types: map[ast.Expr]types.TypeAndValue{}}
	_, err = new(types.Config).Check("slice", fs, []*ast.File{f}, info)
	return f, fs, info, err
}

type Edit struct {
	Line     int
	From, To string
}

func main() {
	raw, err := io.ReadAll(os.Stdin)
	if err != nil {
		panic(err)
	}
	edits := generate(string(raw), os.Args[1], len(os.Args) == 3 && os.Args[2] == "neighbors")
	if err := json.NewEncoder(os.Stdout).Encode(edits); err != nil {
		panic(err)
	}
}

func generate(src, entry string, neighbors bool) []Edit {
	f, fs, info, err := check(src)
	if err != nil {
		panic(err)
	}
	pos := func(p token.Pos) int { return fs.Position(p).Offset }
	text := func(e ast.Expr) string { return src[pos(e.Pos()):pos(e.End())] }
	var edits []Edit
	seen := map[string]bool{}
	emit := func(e ast.Expr, alternatives ...string) {
		a, b := pos(e.Pos()), pos(e.End())
		if strings.Contains(src[a:b], "\n") {
			return
		}
		for _, to := range alternatives {
			changed := src[:a] + to + src[b:]
			if changed == src || seen[changed] {
				continue
			}
			seen[changed] = true
			if _, _, _, err := check(changed); err == nil {
				edits = append(edits, Edit{fs.Position(e.Pos()).Line, text(e), to})
			}
		}
	}
	integer := func(e ast.Expr) bool {
		t, ok := info.TypeOf(e).Underlying().(*types.Basic)
		return ok && t.Info()&types.IsInteger != 0
	}
	for _, decl := range f.Decls {
		fn, ok := decl.(*ast.FuncDecl)
		if !ok || fn.Name.Name != entry {
			continue
		}
		ast.Inspect(fn.Body, func(node ast.Node) bool {
			switch n := node.(type) {
			case *ast.ForStmt, *ast.RangeStmt:
				return false
			case *ast.BinaryExpr:
				// Optional retrospective probe. Only shift simple integer
				// comparisons, including those nested inside disjunctions.
				if neighbors &&
					(n.Op == token.LSS || n.Op == token.GTR) && integer(n.X) && integer(n.Y) {
					shiftComparison(n, text, emit)
				}
			case *ast.IfStmt:
				emit(n.Cond, "false")
				if b, ok := n.Cond.(*ast.BinaryExpr); ok {
					x, y := text(b.X), text(b.Y)
					if b.Op == token.LOR {
						emit(b, x, y, x+" && "+y)
					}
					if (b.Op == token.GTR || b.Op == token.LSS) && integer(b.X) && integer(b.Y) {
						for _, op := range []string{"<=", ">=", "==", "!=", ">", "<"} {
							emit(b, x+" "+op+" "+y)
						}
						for _, limit := range []string{"0", "1", "0xffff", "0x7fffffff", y + " - 1", y + " + 1"} {
							emit(b.Y, limit)
						}
					}
				}
			case *ast.ReturnStmt:
				if len(n.Results) == 1 && integer(n.Results[0]) {
					e := n.Results[0]
					emit(e, "0", "1", "-1", "-2", text(e)+" + 1", text(e)+" - 1")
					for _, p := range fn.Type.Params.List {
						for _, v := range p.Names {
							emit(e, v.Name)
						}
					}
				}
			case *ast.AssignStmt:
				if len(n.Rhs) == 1 && integer(n.Rhs[0]) {
					e := n.Rhs[0]
					t := info.TypeOf(e).String()
					if t == "uint64" || t == "int64" {
						emit(e, t+"(uint32("+text(e)+"))")
					}
					ast.Inspect(e, func(child ast.Node) bool {
						b, ok := child.(*ast.BinaryExpr)
						if ok && b.Op == token.QUO && integer(b.X) && integer(b.Y) {
							x, y := text(b.X), text(b.Y)
							emit(b, "("+x+"+1)/"+y, "("+x+"-1)/"+y, "("+x+"+"+y+"-1)/"+y, x+"/("+y+"+1)", x+"/("+y+"-1)")
						}
						return true
					})
				}
			}
			return true
		})
	}
	return edits
}

func shiftComparison(n *ast.BinaryExpr, text func(ast.Expr) string, emit func(ast.Expr, ...string)) {
	if x, ok := n.X.(*ast.Ident); ok {
		emit(x, x.Name+"+1", x.Name+" + 1")
	}
	if y, ok := n.Y.(*ast.BasicLit); ok && y.Kind == token.INT {
		v, err := strconv.ParseInt(y.Value, 0, 64)
		if err == nil && v >= 0 && v <= 0xffffffff {
			for _, delta := range []int64{-2, -1, 1, 2} {
				if n.Op == token.LSS && v+delta > v {
					continue
				}
				prefix := text(n.X) + " " + n.Op.String() + " "
				emit(n, prefix+fmt.Sprintf("%#x", v+delta), prefix+strconv.FormatInt(v+delta, 10))
			}
			for bits := int64(8); n.Op == token.GTR && bits <= 32; bits *= 2 {
				limit := int64(1) << bits
				emit(y, fmt.Sprintf("%#x", limit), strconv.FormatInt(limit, 10))
			}
		}
	}
}
