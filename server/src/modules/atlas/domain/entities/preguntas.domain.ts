export class FoneticaPregunta {
  idPregunta!: string;
  pregunta!: string | null;
  tema_idTema!: string | null;
  cotejo!: string | null;
  entrada!: string | null;
  orden!: number | null;
}

export class GramaticaPregunta {
  idPregunta!: string;
  pregunta!: string | null;
  tema_idTema!: string | null;
  cotejo!: string | null;
  entrada!: string | null;
  orden!: number | null;
  dataOpciones!: string | null;
  dataPreguntas!: string | null;
  tipo!: string | null;
}
