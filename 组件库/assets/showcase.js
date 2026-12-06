class WorkPrompt extends HTMLElement {
  static get observedAttributes() { return ['data-value']; }
  connectedCallback() { this.render(); }
  attributeChangedCallback() { if (this.isConnected) this.render(); }
  render() {
    const value = this.dataset.value || '';
    const label = document.createElement('strong');
    label.textContent = '提示词';
    const excerpt = document.createElement('div');
    const chars = Array.from(value);
    excerpt.textContent = (chars.length > 80 && this.dataset.summary || chars.slice(0, 80).join('')) || '正在加载…';
    this.replaceChildren(label, excerpt);
    if (chars.length <= 80) return;
    const details = document.createElement('details');
    const summary = document.createElement('summary');
    summary.textContent = '展开全文';
    const rest = document.createElement('div');
    rest.textContent = value;
    details.append(summary, rest);
    details.ontoggle = () => {
      excerpt.hidden = details.open;
      summary.textContent = details.open ? '收起全文' : '展开全文';
    };
    this.append(details);
  }
}
customElements.define('work-prompt', WorkPrompt);
