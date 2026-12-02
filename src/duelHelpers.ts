import { cityIds, type CityState, type Player } from "./boardData";
import { cardById, getEffect, getZarDeltas, hasEffect } from "./cardsData";
import { defaultDuelConfig, type DuelConfig } from "./gameTypes";

/** Kart kataloğundaki tüm Akın efektlerini DuelConfig üzerine eşler. */
export function buildDuelConfigFromCard(
  atk: number,
  sq: number,
  cardId: string,
  owners: Record<number, CityState>,
  players: Player[],
  subedeyFirstLost?: boolean,
): DuelConfig {
  const city = owners[sq];
  const def = city.owner as number;
  const cfg = defaultDuelConfig(atk, def, sq, city, true);
  cfg.cardId = cardId;

  const card = cardById(cardId);
  if (!card) return cfg;

  // Kale bonusu iptali (Kuşatma Kuleleri, Şahi Topu, Cengizhan)
  if (hasEffect(card, "kale_yok_say") || hasEffect(card, "kale_bonusu_yok") || hasEffect(card, "savunma_bonuslari_yok") || hasEffect(card, "kale_bonusu_yok_saldiran")) {
    cfg.kale = false;
  }

  // Kurallar & Kısıtlamalar
  if (hasEffect(card, "savunma_kart_siniri")) {
    cfg.defCardLimit = Number(getEffect(card, "savunma_kart_siniri")?.sayi ?? 1);
  }
  if (hasEffect(card, "kira_iptal")) {
    cfg.noRentOnLoseTurns = Number(getEffect(card, "kira_iptal")?.sure_tur ?? 1);
  }
  if (hasEffect(card, "esitlikte")) cfg.tieWinsAtk = true;
  if (hasEffect(card, "esitlikte_tekrar")) cfg.repeatOnTie = true;
  if (hasEffect(card, "savunan_zar_karti_yasak")) cfg.forbidDefDiceCards = true;
  if (hasEffect(card, "savunan_destek_yasak")) cfg.forbidDefSupport = true;
  if (hasEffect(card, "red_x_yasak") || hasEffect(card, "savunan_red_x_yasak")) cfg.forbidRedX = true;
  if (hasEffect(card, "savunan_kapali_kart_yasak")) cfg.forbidDefClosed = true;
  if (hasEffect(card, "barisci_kart_yasak")) cfg.forbidPeaceful = true;
  if (hasEffect(card, "savunan_kartlari_acar")) cfg.openDefHand = true;

  // Zar değiştiriciler & Akın öncesi bonuslar
  const deltas = getZarDeltas(card);
  cfg.atkBonus += deltas.self;
  cfg.defBonus += deltas.enemy;

  if (hasEffect(card, "sehir_basina_zar")) {
    const ownCount = cityIds.filter((id) => owners[id].owner === atk && !owners[id].destroyed).length;
    cfg.atkBonus += ownCount * Number(getEffect(card, "sehir_basina_zar")?.miktar ?? 1);
  }

  // Erlik Han buff'ı varsa uygula (düşüşü GameBoard yönetir)
  const erlik = players[atk].nextAkinBuff;
  if (erlik.count > 0) {
    cfg.atkBonus += erlik.amount;
  }

  // Kazanma ödülleri & Kaybetme cezaları
  if (hasEffect(card, "cift_zar_bonus")) {
    cfg.doubleDiceLoot = Number(getEffect(card, "cift_zar_bonus")?.kasadan ?? 100);
  }
  if (hasEffect(card, "kazaninca_bedava_ilerle")) cfg.extraRollOnWin = true;
  if (hasEffect(card, "kazaninca_banka")) {
    cfg.winBankBonus += Number(getEffect(card, "kazaninca_banka")?.miktar ?? 200);
  }
  if (hasEffect(card, "kazaninca_bonus")) {
    cfg.winBankBonus += Number(getEffect(card, "kazaninca_bonus")?.miktar ?? 150);
  }
  if (hasEffect(card, "kazaninca_kasa")) {
    cfg.winKeepCityBonus = Number(getEffect(card, "kazaninca_kasa")?.miktar ?? 100);
  }
  if (hasEffect(card, "kazaninca_ceza_kasana")) {
    cfg.winPunishBoth = Number(getEffect(card, "kazaninca_ceza_kasana")?.miktar ?? 200);
  }
  if (hasEffect(card, "kazaninca_sehir_ve_asker")) {
    cfg.winStealSoldiers += Number(getEffect(card, "kazaninca_sehir_ve_asker")?.miktar ?? 200);
  }
  if (hasEffect(card, "kazaninca_kasa_ganimet")) {
    cfg.winStealSoldiers += Number(getEffect(card, "kazaninca_kasa_ganimet")?.miktar ?? 200);
    cfg.losePenaltyToBank = true;
  }
  if (hasEffect(card, "kazaninca_mukafat")) {
    cfg.winRichestTribute = Number(getEffect(card, "kazaninca_mukafat")?.miktar ?? 100);
  }
  if (hasEffect(card, "esir_al")) {
    cfg.winRansom = 200;
  }
  if (hasEffect(card, "kazaninca_bedava_taht")) cfg.winFreeTaht = true;
  if (hasEffect(card, "kazaninca_bedava_kale")) cfg.winFreeKale = true;
  if (hasEffect(card, "kazaninca_sehir_sahipsiz") || hasEffect(card, "kazaninca_sehir_yut")) {
    cfg.winEmptyCity = true;
  }
  if (hasEffect(card, "kazaninca_sahibine_geri_ver")) {
    cfg.winReturnToPrevOwner = Number(getEffect(card, "sahipten_asker_al")?.miktar ?? 250);
  }
  if (hasEffect(card, "kazaninca_komsu_sehir_akini")) cfg.winAdjacentAttack = true;
  if (hasEffect(card, "kazaninca_kart_at")) {
    cfg.compensationInsteadOfCity = -1; // Bayanay: şehri almaz, kart atar
    cfg.winDiscardChoiceFromDef = Number(getEffect(card, "kazaninca_kart_at")?.secilen ?? 2);
  }
  if (hasEffect(card, "cift_toplam_tekrar_akin")) cfg.winPargaliEvenChain = true;
  if (hasEffect(card, "fark_basina_asker")) {
    cfg.winFarkPerPoint = Number(getEffect(card, "fark_basina_asker")?.miktar ?? 50);
  }
  if (hasEffect(card, "fetih_sonrasi_banka")) cfg.winFetihHalfBank = true;
  if (hasEffect(card, "fethedince_kart_al")) {
    cfg.stealCardOnWin = Number(getEffect(card, "fethedince_kart_al")?.miktar ?? 1);
  }
  if (hasEffect(card, "kazaninca_sehir_yerine_tazminat")) {
    cfg.compensationInsteadOfCity = Number(getEffect(card, "kazaninca_sehir_yerine_tazminat")?.miktar ?? 450);
  }
  if (hasEffect(card, "kaybedince_ceza_yok")) cfg.noLosePenalty = true;
  if (hasEffect(card, "istenmeyen_zar_ceza_yok")) cfg.atillaOptOut = true;
  if (hasEffect(card, "kaybedince_banka")) {
    cfg.losePenaltyAmount = Number(getEffect(card, "kaybedince_banka")?.miktar ?? 200);
    cfg.losePenaltyToBank = true;
  }
  if (hasEffect(card, "kaybedince_geri")) {
    cfg.loseRetreatSquares = Number(getEffect(card, "kaybedince_geri")?.kare ?? 2);
  }
  if (hasEffect(card, "savunan_iki_zar_dusuk")) {
    cfg.defRollMinMaxMode = "2pickLow";
  }
  if (hasEffect(card, "cift_akin")) {
    const e = getEffect(card, "cift_akin");
    cfg.atkBonus += Number(e?.zar_bonus ?? 1);
    cfg.subedeyStep = subedeyFirstLost === undefined ? 1 : 2;
    cfg.subedeyFirstLost = subedeyFirstLost;
    cfg.subedeyFirstCity = sq;
  }
  if (hasEffect(card, "tekrar_akin")) {
    cfg.canRepeatOnWin = true;
    cfg.retryCostOnLose = Number(getEffect(card, "tekrar_akin")?.kaybedince_odeme ?? 500);
  }
  if (hasEffect(card, "rakip_tuzagi_iptal")) cfg.ignoreTrapCards = true;
  if (hasEffect(card, "karsi_kart_bosa")) cfg.ignoreCounterCards = true;

  return cfg;
}
