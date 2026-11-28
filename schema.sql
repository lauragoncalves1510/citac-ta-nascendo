CREATE TABLE usuario_aluno (
    id integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY,
    nome varchar(255) NOT NULL,
    email varchar(255) NOT NULL UNIQUE,
    telefone varchar(16),
    senha_hash varchar(255) NOT NULL
);

CREATE TABLE usuario_prof (
    id integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY,
    email varchar(255) NOT NULL UNIQUE,
    nome varchar(255) NOT NULL,
    telefone varchar(16),
    senha_hash varchar(255) NOT NULL
);

CREATE TABLE evento (
    id integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY,
    nome varchar(255) NOT NULL,
    descricao text,
    imagem text,
    local text NOT NULL,
    data_inicio date NOT NULL,
    data_fim date,
    link text,
    id_criador integer NOT NULL,

    FOREIGN KEY (id_criador) REFERENCES usuario_prof (id) ON DELETE CASCADE
);

CREATE TABLE evento_aluno (
    id integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY,
    id_evento integer NOT NULL,
    id_aluno integer NOT NULL,

    FOREIGN KEY (id_evento) REFERENCES evento (id) ON DELETE CASCADE,
    FOREIGN KEY (id_aluno) REFERENCES usuario_aluno (id) ON DELETE CASCADE,
    UNIQUE (id_evento, id_aluno)
);

CREATE TABLE evento_professor (
    id integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY,
    id_evento integer NOT NULL,
    id_professor integer NOT NULL,

    FOREIGN KEY (id_evento) REFERENCES evento (id) ON DELETE CASCADE,
    FOREIGN KEY (id_professor) REFERENCES usuario_prof (id) ON DELETE CASCADE,
    UNIQUE (id_evento, id_professor)
);

CREATE TABLE professor_aluno (
    id integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY,
    id_professor integer NOT NULL,
    id_aluno integer NOT NULL,

    FOREIGN KEY (id_professor) REFERENCES usuario_prof (id) ON DELETE CASCADE,
    FOREIGN KEY (id_aluno) REFERENCES usuario_aluno (id) ON DELETE CASCADE,
    UNIQUE (id_professor, id_aluno)
);

CREATE TABLE projeto (
    id integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY,
    nome varchar(255) NOT NULL,
    descricao text,
    imagem text,
    links text,
    tipo_de_projeto varchar(128) NOT NULL
); 

CREATE TABLE projeto_aluno (
    id integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY,
    id_projeto integer NOT NULL,
    id_aluno integer NOT NULL,

    FOREIGN KEY (id_projeto) REFERENCES projeto (id) ON DELETE CASCADE,
    FOREIGN KEY (id_aluno) REFERENCES usuario_aluno (id) ON DELETE CASCADE,
    UNIQUE (id_projeto, id_aluno)
);

CREATE TABLE projeto_professor (
    id integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY,
    id_projeto integer NOT NULL,
    id_professor integer NOT NULL,

    FOREIGN KEY (id_projeto) REFERENCES projeto (id) ON DELETE CASCADE,
    FOREIGN KEY (id_professor) REFERENCES usuario_prof (id) ON DELETE CASCADE,
    UNIQUE (id_projeto, id_professor)
);
