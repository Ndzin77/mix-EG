import { Component, type ReactNode } from "react";

/**
 * Se algo de fora (tradutor, extensão) mexer na tela e o desenho quebrar,
 * só este pedaço se refaz sozinho — o carrinho e a venda continuam intactos.
 */
export class BlindagemPdv extends Component<{ children: ReactNode }, { versao: number; falhas: number }> {
  state = { versao: 0, falhas: 0 };

  static getDerivedStateFromError() {
    return null;
  }

  componentDidCatch(erro: unknown) {
    console.warn("PDV recomposto após falha de desenho", erro);
    /* Tenta refazer algumas vezes; se insistir, deixa o erro subir. */
    if (this.state.falhas < 5) {
      this.setState((s) => ({ versao: s.versao + 1, falhas: s.falhas + 1 }));
      setTimeout(() => this.setState({ falhas: 0 }), 10_000);
    } else {
      throw erro;
    }
  }

  render() {
    return (
      <div key={this.state.versao} className="contents">
        {this.props.children}
      </div>
    );
  }
}
