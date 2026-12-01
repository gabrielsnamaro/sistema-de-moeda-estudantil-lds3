package br.edu.pucminas.moedaestudantil.controller;

import br.edu.pucminas.moedaestudantil.exception.AcessoNegadoException;
import br.edu.pucminas.moedaestudantil.exception.CampoInvalidoException;
import br.edu.pucminas.moedaestudantil.exception.NaoAutenticadoException;
import br.edu.pucminas.moedaestudantil.exception.TransicaoInvalidaException;
import com.fasterxml.jackson.databind.JsonMappingException;
import jakarta.persistence.EntityNotFoundException;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.validation.FieldError;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

import java.time.LocalDateTime;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.stream.Collectors;

@RestControllerAdvice
public class GlobalExceptionHandler {

    @ExceptionHandler(EntityNotFoundException.class)
    public ResponseEntity<Map<String, String>> handleEntityNotFound(EntityNotFoundException ex) {
        return ResponseEntity.status(HttpStatus.NOT_FOUND).body(Map.of(
                "erro", ex.getMessage(),
                "timestamp", LocalDateTime.now().toString()
        ));
    }

    @ExceptionHandler(IllegalArgumentException.class)
    public ResponseEntity<Map<String, String>> handleIllegalArgument(IllegalArgumentException ex) {
        return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(Map.of(
                "erro", ex.getMessage(),
                "timestamp", LocalDateTime.now().toString()
        ));
    }

    // Erro ligado a um campo: devolve também "campos" para o front-end destacar o campo certo.
    @ExceptionHandler(CampoInvalidoException.class)
    public ResponseEntity<Map<String, Object>> handleCampoInvalido(CampoInvalidoException ex) {
        return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(Map.of(
                "erro", ex.getMessage(),
                "campos", Map.of(ex.getCampo(), ex.getMessage()),
                "timestamp", LocalDateTime.now().toString()
        ));
    }

    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<Map<String, Object>> handleValidationExceptions(MethodArgumentNotValidException ex) {
        String mensagemConsolidada = ex.getBindingResult()
                .getFieldErrors()
                .stream()
                .map(FieldError::getDefaultMessage)
                .collect(Collectors.joining(" "));

        if (mensagemConsolidada.isBlank()) {
            mensagemConsolidada = "Dados de entrada inválidos.";
        }

        Map<String, String> campos = new LinkedHashMap<>();
        for (FieldError erro : ex.getBindingResult().getFieldErrors()) {
            campos.putIfAbsent(erro.getField(), erro.getDefaultMessage());
        }

        return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(Map.of(
                "erro", mensagemConsolidada,
                "campos", campos,
                "timestamp", LocalDateTime.now().toString()
        ));
    }

    // JSON que não pôde ser lido: tipo errado ou número maior que o limite de um inteiro
    // (2.147.483.647). Antes caía na resposta padrão do Spring, sem a chave "erro".
    @ExceptionHandler(HttpMessageNotReadableException.class)
    public ResponseEntity<Map<String, Object>> handleMensagemIlegivel(HttpMessageNotReadableException ex) {
        String campo = null;
        if (ex.getCause() instanceof JsonMappingException mapping && !mapping.getPath().isEmpty()) {
            campo = mapping.getPath().get(mapping.getPath().size() - 1).getFieldName();
        }

        Map<String, Object> corpo = new LinkedHashMap<>();
        if (campo != null) {
            String mensagem = "O valor informado no campo \"" + campo + "\" é inválido ou grande demais.";
            corpo.put("erro", mensagem);
            corpo.put("campos", Map.of(campo, mensagem));
        } else {
            corpo.put("erro", "Não foi possível ler os dados enviados. Verifique os valores informados.");
        }
        corpo.put("timestamp", LocalDateTime.now().toString());
        return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(corpo);
    }

    @ExceptionHandler(NaoAutenticadoException.class)
    public ResponseEntity<Map<String, String>> handleNaoAutenticado(NaoAutenticadoException ex) {
        return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(Map.of(
                "erro", ex.getMessage(),
                "timestamp", LocalDateTime.now().toString()
        ));
    }

    @ExceptionHandler(AcessoNegadoException.class)
    public ResponseEntity<Map<String, String>> handleAcessoNegado(AcessoNegadoException ex) {
        return ResponseEntity.status(HttpStatus.FORBIDDEN).body(Map.of(
                "erro", ex.getMessage(),
                "timestamp", LocalDateTime.now().toString()
        ));
    }

    @ExceptionHandler(TransicaoInvalidaException.class)
    public ResponseEntity<Map<String, String>> handleTransicaoInvalida(TransicaoInvalidaException ex) {
        return ResponseEntity.status(HttpStatus.CONFLICT).body(Map.of(
                "erro", ex.getMessage(),
                "timestamp", LocalDateTime.now().toString()
        ));
    }

    @ExceptionHandler(DataIntegrityViolationException.class)
    public ResponseEntity<Map<String, String>> handleDataIntegrity(DataIntegrityViolationException ex) {
        return ResponseEntity.status(HttpStatus.CONFLICT).body(Map.of(
                "erro", "Não é possível concluir a operação: o registro possui vínculos (transações, vantagens ou cupons).",
                "timestamp", LocalDateTime.now().toString()
        ));
    }
}
