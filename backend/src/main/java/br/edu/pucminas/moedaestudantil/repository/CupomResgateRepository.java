package br.edu.pucminas.moedaestudantil.repository;

import br.edu.pucminas.moedaestudantil.model.CupomResgate;
import br.edu.pucminas.moedaestudantil.model.enums.StatusResgate;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

@Repository
public interface CupomResgateRepository extends JpaRepository<CupomResgate, Long> {

    Optional<CupomResgate> findByCodigoGerado(String codigoGerado);

    List<CupomResgate> findByAlunoIdOrderByDataGeracaoDesc(Long alunoId);

    List<CupomResgate> findByVantagemEmpresaParceiraIdOrderByDataGeracaoDesc(Long empresaId);

    List<CupomResgate> findByStatusAndDataExpiracaoBefore(StatusResgate status, LocalDateTime limite);

    List<CupomResgate> findByStatusIsNullOrDataExpiracaoIsNull();
}
