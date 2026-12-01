package br.edu.pucminas.moedaestudantil.controller;

import br.edu.pucminas.moedaestudantil.config.AuthInterceptor;
import br.edu.pucminas.moedaestudantil.config.GerenciadorConfiguracoes;
import br.edu.pucminas.moedaestudantil.dto.ConfiguracaoDTO;
import br.edu.pucminas.moedaestudantil.dto.UsuarioAutenticado;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestAttribute;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/configuracoes")
public class ConfiguracaoController {

    private final GerenciadorConfiguracoes gerenciador;

    public ConfiguracaoController(GerenciadorConfiguracoes gerenciador) {
        this.gerenciador = gerenciador;
    }

    // Qualquer usuário autenticado pode consultar (ex.: a empresa vê o custo máximo permitido).
    @GetMapping
    public ResponseEntity<ConfiguracaoDTO> consultar(
            @RequestAttribute(AuthInterceptor.ATRIBUTO_USUARIO) UsuarioAutenticado usuario) {
        return ResponseEntity.ok(gerenciador.getConfiguracoes());
    }

    @PutMapping
    public ResponseEntity<ConfiguracaoDTO> atualizar(
            @RequestAttribute(AuthInterceptor.ATRIBUTO_USUARIO) UsuarioAutenticado usuario,
            @Valid @RequestBody ConfiguracaoDTO dto) {
        return ResponseEntity.ok(gerenciador.atualizar(usuario, dto));
    }
}
