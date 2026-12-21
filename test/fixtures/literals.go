package main

func build(items []string) *Config {
	handlers := []func(){
		func() {
			run()
		},
	}
	cfg := &Config{
		Addr: ":8080",
		TLS: TLS{
			Cert: "a.pem",
		},
	}
	register(Route{
		Path: "/",
	}, handlers)
	for _, s := range items {
		go func(name string) {
			use(name)
		}(s)
	}
	if len(items) > 0 &&
		cfg != nil {
		return cfg
	}
	return &Config{
		Addr: ":9090",
	}
}
