package br.edu.pucminas.moedaestudantil.model;

import br.edu.pucminas.moedaestudantil.model.enums.TipoPerfil;
import jakarta.persistence.Entity;
import jakarta.persistence.PrimaryKeyJoinColumn;
import jakarta.persistence.Table;

// Perfil responsável por administrar as configurações globais do sistema (Release 3).
@Entity
@Table(name = "administradores")
@PrimaryKeyJoinColumn(name = "usuario_id")
public class Administrador extends Usuario {

    public Administrador() {
        setTipoPerfil(TipoPerfil.ADMINISTRADOR);
    }

    public Administrador(String nome, String email, String login, String senha) {
        super(nome, email, login, senha, TipoPerfil.ADMINISTRADOR);
    }
}
