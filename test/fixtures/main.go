package main

import (
	"fmt"
	"strings"
)

type Server struct {
	Name  string
	Ports []int
}

func (s *Server) Describe(prefix string) string {
	return fmt.Sprintf(
		"%s %s %v",
		prefix,
		s.Name,
		s.Ports,
	)
}

func main() {
	servers := []Server{
		{
			Name:  "api",
			Ports: []int{80, 443},
		},
		{Name: "db", Ports: []int{5432}},
	}
	routes := map[string]func() string{
		"/": func() string {
			return "home"
		},
	}
	for i := 0; i < len(servers); i++ {
		if v, ok := routes["/"]; ok {
			fmt.Println(v())
		} else {
			fmt.Println("none")
		}
	}
	switch name := strings.ToUpper("x"); name {
	case "X":
		fmt.Println("x")
		fmt.Println("again")
	default:
		fmt.Println("other")
	}
}
