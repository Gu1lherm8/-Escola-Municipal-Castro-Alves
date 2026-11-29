// ============================================================================
// ROBÔ DE ARQUIVAMENTO OFICIAL DE DECLARAÇÕES NO GOOGLE DRIVE
// Escola Municipal João Edson Pereira de Carvalho — Planaltina - GO
// ============================================================================
// INSTRUÇÕES:
// 1. Acesse script.google.com na conta da escola (secretariacastroalves7@gmail.com)
// 2. Crie um "Novo projeto", cole todo este código e salve.
// 3. Clique em "Implantar" > "Nova implantação" > Tipo: "App da Web".
// 4. Em "Executar como": Eu (secretariacastroalves7@gmail.com).
// 5. Em "Quem pode acessar": Qualquer pessoa (a segurança é garantida pela CHAVE_SECRETA abaixo).
// 6. Copie a URL gerada e cole no botão "⚙️ Conectar Drive" do site!
// ============================================================================

const PASTA_RAIZ_DECLARACOES_ID = "13Mq-RBrnxNAw4n5-pwTwCsKa1oH_bvJK"; // Pasta DECLARAÇÕES do seu print
const CHAVE_SECRETA = "JOAO_EDSON_2026_SEGURO"; // Troque se quiser, e use a mesma no site

function doPost(e) {
  try {
    const dados = JSON.parse(e.postData.contents);

    // 1. Trava de Segurança (Chave Secreta)
    if (!dados.token || dados.token !== CHAVE_SECRETA) {
      return responderJson({ ok: false, erro: "Chave secreta inválida ou não autorizada." });
    }

    // 2. Localiza a pasta da categoria dentro de DECLARAÇÕES (e a subpasta do ano, ex: 2026)
    const pastaRaiz = DriveApp.getFolderById(PASTA_RAIZ_DECLARACOES_ID);
    const pastaCategoria = obterOuCriarSubpasta(pastaRaiz, dados.pastaDestino || "OUTRAS DECLARAÇÕES");
    const pastaAno = obterOuCriarSubpasta(pastaCategoria, dados.ano || String(new Date().getFullYear()));

    // 3. Monta o Documento Oficial e converte para PDF
    const doc = DocumentApp.create("__TEMP_DECL_" + dados.protocolo);
    const body = doc.getBody();
    body.setMarginTop(56).setMarginBottom(56).setMarginLeft(62).setMarginRight(62);

    const pCab = body.appendParagraph(
      "ESTADO DE GOIÁS\n" +
      "MUNICÍPIO DE PLANALTINA\n" +
      "SECRETARIA MUNICIPAL DE EDUCAÇÃO\n" +
      "ESCOLA MUNICIPAL JOÃO EDSON PEREIRA DE CARVALHO\n" +
      "QUADRA 04 ÁREA ESPECIAL SETOR SUL\n" +
      "CÓDIGO DA ESCOLA (INEP): 52050858\n" +
      "E-MAIL: em.castro.alves.sul@gmail.com | TELEFONE: (61) 99282-1474"
    );
    pCab.setAlignment(DocumentApp.HorizontalAlignment.CENTER);
    pCab.editAsText().setFontFamily("Calibri").setFontSize(9).setForegroundColor("#111111");

    body.appendParagraph("");
    body.appendParagraph("");

    const pTit = body.appendParagraph(dados.titulo || "DECLARAÇÃO");
    pTit.setAlignment(DocumentApp.HorizontalAlignment.CENTER);
    pTit.editAsText().setFontFamily("Calibri").setFontSize(13).setBold(true).setForegroundColor("#111111");

    body.appendParagraph("");

    (dados.paragrafos || []).forEach(function (txt) {
      const p = body.appendParagraph(txt);
      p.setAlignment(DocumentApp.HorizontalAlignment.JUSTIFY);
      p.setIndentFirstLine(36);
      p.setLineSpacing(1.5);
      p.editAsText().setFontFamily("Calibri").setFontSize(11.5).setForegroundColor("#111111");
    });

    body.appendParagraph("");
    const pData = body.appendParagraph(dados.dataExtenso || "");
    pData.setAlignment(DocumentApp.HorizontalAlignment.RIGHT);
    pData.editAsText().setFontFamily("Calibri").setFontSize(11.5).setForegroundColor("#111111");

    body.appendParagraph("");
    body.appendParagraph("");
    body.appendParagraph("");

    const pAss = body.appendParagraph(
      "_________________________________________\n" +
      (dados.assinanteNome || "") + "\n" +
      (dados.assinanteCargo || "")
    );
    pAss.setAlignment(DocumentApp.HorizontalAlignment.CENTER);
    pAss.editAsText().setFontFamily("Calibri").setFontSize(11).setForegroundColor("#111111");

    body.appendParagraph("");
    const pRod = body.appendParagraph(
      "Protocolo: " + dados.protocolo + "  |  Emitido por: " + (dados.emitidoPor || "Secretaria")
    );
    pRod.setAlignment(DocumentApp.HorizontalAlignment.CENTER);
    pRod.editAsText().setFontFamily("Calibri").setFontSize(8).setForegroundColor("#64748b");

    doc.saveAndClose();

    // 4. Salva o PDF diretamente dentro da pasta certa (ex: DECLARAÇÃO COMPARECIMENTO PAIS > 2026)
    const dataHojeArq = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), "yyyy-MM-dd");
    const nomeLimpo = (dados.nomePessoa || "SEM_NOME").toUpperCase().replace(/[\\/:*?"<>|]/g, "");
    const pdfBlob = doc.getAs("application/pdf");
    pdfBlob.setName(dataHojeArq + " - " + nomeLimpo + " (" + dados.protocolo + ").pdf");

    const arquivoPdf = pastaAno.createFile(pdfBlob);
    DriveApp.getFileById(doc.getId()).setTrashed(true);

    return responderJson({
      ok: true,
      url: arquivoPdf.getUrl(),
      protocolo: dados.protocolo
    });

  } catch (erro) {
    return responderJson({ ok: false, erro: erro.toString() });
  }
}

function obterOuCriarSubpasta(pastaPai, nome) {
  const it = pastaPai.getFoldersByName(nome);
  if (it.hasNext()) return it.next();
  return pastaPai.createFolder(nome);
}

function responderJson(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}
