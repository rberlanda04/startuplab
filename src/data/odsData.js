// Os 17 ODS oficiais da ONU + o ODS 18, proposta brasileira de igualdade
// étnico-racial liderada pelo Ministério da Igualdade Racial, Ipea e IBGE (2023).
// Agrupamento pelos 5 eixos oficiais da Agenda 2030 (Pessoas, Prosperidade,
// Planeta, Paz, Parcerias); o ODS 18 recebe o eixo à parte "br".
export const PILARES = {
  pessoas: { nome: "Pessoas", cor: "review" },
  prosperidade: { nome: "Prosperidade", cor: "gold" },
  planeta: { nome: "Planeta", cor: "forest" },
  paz: { nome: "Paz", cor: "paz" },
  parcerias: { nome: "Parcerias", cor: "parcerias" },
  br: { nome: "Proposta do Brasil", cor: "br" },
};

export const ODS = [
  { numero: 1, nome: "Erradicação da Pobreza", pilar: "pessoas" },
  { numero: 2, nome: "Fome Zero e Agricultura Sustentável", pilar: "pessoas" },
  { numero: 3, nome: "Saúde e Bem-Estar", pilar: "pessoas" },
  { numero: 4, nome: "Educação de Qualidade", pilar: "pessoas" },
  { numero: 5, nome: "Igualdade de Gênero", pilar: "pessoas" },
  { numero: 6, nome: "Água Potável e Saneamento", pilar: "pessoas" },
  { numero: 7, nome: "Energia Limpa e Acessível", pilar: "prosperidade" },
  { numero: 8, nome: "Trabalho Decente e Crescimento Econômico", pilar: "prosperidade" },
  { numero: 9, nome: "Indústria, Inovação e Infraestrutura", pilar: "prosperidade" },
  { numero: 10, nome: "Redução das Desigualdades", pilar: "prosperidade" },
  { numero: 11, nome: "Cidades e Comunidades Sustentáveis", pilar: "prosperidade" },
  { numero: 12, nome: "Consumo e Produção Responsáveis", pilar: "planeta" },
  { numero: 13, nome: "Ação Contra a Mudança Global do Clima", pilar: "planeta" },
  { numero: 14, nome: "Vida na Água", pilar: "planeta" },
  { numero: 15, nome: "Vida Terrestre", pilar: "planeta" },
  { numero: 16, nome: "Paz, Justiça e Instituições Eficazes", pilar: "paz" },
  { numero: 17, nome: "Parcerias e Meios de Implementação", pilar: "parcerias" },
  { numero: 18, nome: "Igualdade Étnico-Racial", pilar: "br", proposta: true },
];
