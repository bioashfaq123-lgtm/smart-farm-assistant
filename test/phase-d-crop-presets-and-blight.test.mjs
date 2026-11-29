import test from "node:test";
import assert from "node:assert/strict";
import { searchKnowledgeBase } from "../src/lib/knowledge/retrievalEngine.ts";
import { VERIFIED_PESTICIDES } from "../src/lib/knowledge/pesticideRegistry.ts";

test("1. Maize Leaf Blight Retrieval: Resolves to Turcicum & Maydis Blight (not FAW)", () => {
  const resultEn = searchKnowledgeBase({ query: "maize leaf blight", crop: "Maize" });
  assert.equal(resultEn.records[0]?.id, "rec_dis_maize_turcicum_blight");
  assert.match(resultEn.records[0]?.title, /టర్సికమ్ ఆకు ఎండు తెగులు/);

  // Verified CIBRC chemical matching
  const hasApprovedFungicide = resultEn.verifiedChemicals.some(
    (c) => c.id === "mancozeb_75_wp" || c.id === "azoxystrobin_18_2_difenoconazole_11_4_sc" || c.id === "propiconazole_25_ec"
  );
  assert.ok(hasApprovedFungicide, "Mancozeb or Azoxystrobin+Difenoconazole matched for Maize Leaf Blight");

  // Telugu symptom query
  const resultTe = searchKnowledgeBase({ query: "బోటు ఆకారపు బూడిద మచ్చలు ఆకు ఎండు తెగులు", crop: "Maize" });
  assert.equal(resultTe.records[0]?.id, "rec_dis_maize_turcicum_blight");
});

test("2. Maize Fall Armyworm vs Leaf Blight Distinction", () => {
  const resultFAW = searchKnowledgeBase({ query: "కత్తెర పురుగు సుడులలో రంపపు పొట్టు", crop: "Maize" });
  assert.equal(resultFAW.records[0]?.id, "rec_pest_maize_fall_armyworm");

  const resultBorer = searchKnowledgeBase({ query: "కాండం తొలిచే పురుగు మొవ్వు కుళ్ళు dead heart", crop: "Maize" });
  assert.equal(resultBorer.records[0]?.id, "rec_pest_maize_stem_borer");

  const resultZinc = searchKnowledgeBase({ query: "తెల్ల మొవ్వు zinc deficiency", crop: "Maize" });
  assert.equal(resultZinc.records[0]?.id, "rec_nutr_maize_zinc_deficiency");
});

test("3. Groundnut, Tomato, Redgram & Turmeric PJTSAU Disease Knowledge Resolution", () => {
  // Groundnut Tikka
  const resGn = searchKnowledgeBase({ query: "తిక్క ఆకు మచ్చ తెగులు tikka", crop: "Groundnut" });
  assert.equal(resGn.records[0]?.id, "rec_dis_groundnut_tikka");

  // Tomato Early Blight
  const resTom = searchKnowledgeBase({ query: "early blight target board", crop: "Tomato" });
  assert.equal(resTom.records[0]?.id, "rec_dis_tomato_early_blight");

  // Tomato Leaf Curl
  const resTomCurl = searchKnowledgeBase({ query: "ఆకు ముడత వైరస్ leaf curl", crop: "Tomato" });
  assert.equal(resTomCurl.records[0]?.id, "rec_dis_tomato_leaf_curl");

  // Redgram Wilt
  const resRedWilt = searchKnowledgeBase({ query: "ఎండు తెగులు fusarium wilt", crop: "Redgram" });
  assert.equal(resRedWilt.records[0]?.id, "rec_dis_redgram_fusarium_wilt");

  // Redgram Sterility Mosaic
  const resRedSMD = searchKnowledgeBase({ query: "బంజీ తెగులు sterility mosaic", crop: "Redgram" });
  assert.equal(resRedSMD.records[0]?.id, "rec_dis_redgram_sterility_mosaic");

  // Turmeric Rhizome Rot & Leaf Spot
  const resTurmRot = searchKnowledgeBase({ query: "దుంప కుళ్ళు rhizome rot", crop: "Turmeric" });
  assert.equal(resTurmRot.records[0]?.id, "rec_hort_turmeric_rhizome_rot");

  const resTurmSpot = searchKnowledgeBase({ query: "ఆకు మచ్చ leaf spot", crop: "Turmeric" });
  assert.equal(resTurmSpot.records[0]?.id, "rec_dis_turmeric_leaf_spot");
});

test("4. Statutory Chemical Registry Integrity for Leaf Blight & Sucking Pests", () => {
  const mancozeb = VERIFIED_PESTICIDES.find((p) => p.id === "mancozeb_75_wp");
  assert.ok(mancozeb, "Mancozeb 75% WP is registered");
  assert.equal(mancozeb.dosagePerLiterWater, "2.5 g/L");
  assert.ok(mancozeb.approvedCrops.includes("Maize"));

  const azoxy = VERIFIED_PESTICIDES.find((p) => p.id === "azoxystrobin_18_2_difenoconazole_11_4_sc");
  assert.ok(azoxy, "Azoxystrobin + Difenoconazole is registered");
  assert.equal(azoxy.dosagePerLiterWater, "1.0 mL/L");

  const thiamethoxam = VERIFIED_PESTICIDES.find((p) => p.id === "thiamethoxam_25_wg");
  assert.ok(thiamethoxam, "Thiamethoxam 25% WG is registered");
  assert.equal(thiamethoxam.dosagePerLiterWater, "0.3 g/L");
});
