// Dados de contato do site. Preencha aqui, não precisa mexer em mais nada.
window.SITE = {
  nome: "CPL de Autopeças de Atibaia e Região",

  whatsapp: {
    numero: "", // só dígitos com 55 + DDD, ex.: 5511999998888. Vazio = botão não aparece.
    mensagem: "Olá! Vi o site da CPL de Autopeças e quero saber como participar.",
  },

  contato: {
    email: "", // e-mail que recebe os cadastros. Vazio = o formulário avisa que ainda não está ligado.
    web3formsChave: "", // opcional: chave de https://web3forms.com. Se vazio, usa FormSubmit.
    assunto: "Novo cadastro pelo site da CPL de Autopeças",
  },

  // Fundo que desce com a rolagem. total: 0 usa a fábrica ilustrada.
  // Com o vídeo do Google Flow fatiado (fonte/montar-flow.ps1), coloque aqui o total impresso pelo script.
  fundo: { total: 0, src: "assets/frames/fundo/f_{n}.webp" },

  // Filme de abertura
  frames: {
    desktop: { total: 80, src: "assets/frames/desktop/f_{n}.webp", trilha: "assets/frames/desktop/trilha.json" },
    mobile: { total: 64, src: "assets/frames/mobile/f_{n}.webp", trilha: "assets/frames/mobile/trilha.json" },
  },
};
