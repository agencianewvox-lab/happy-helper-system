import { describe, expect, it } from "vitest";
import { automaticPendingRows, type ContextFinding } from "../../supabase/functions/_shared/context-pending";

const activation = "2026-12-01T10:00:00Z";
const clear: ContextFinding = {
  group_id: "cliente-a", source_id: "pedido-1", owner_id: "gestor-a",
  open_with_context: true, confidence: "alta", type: "Demanda",
  message: "Netto, ajuste a campanha até amanhã", suggested_action: "Ajustar campanha",
  timestamp: "2026-12-02T09:00:00Z",
};
describe("Abertura automática de pendências", () => {
  it("grava evidência e responsável para um pedido novo confirmado", () => {
    expect(automaticPendingRows([clear], activation)).toMatchObject([
      { source_message_id: "pedido-1", assignee_user_id: "gestor-a", evidence: clear.message, resolved: false },
    ]);
  });
  it("aguarda ativação e exclui pedidos anteriores, ambíguos ou sem responsável", () => {
    expect(automaticPendingRows([clear], null)).toEqual([]);
    expect(automaticPendingRows([
      { ...clear, confidence: "media" }, { ...clear, open_with_context: false },
      { ...clear, owner_id: undefined }, { ...clear, source_id: undefined },
      { ...clear, timestamp: "2026-11-30T09:00:00Z" }, { ...clear, timestamp: "inválido" },
    ], activation)).toEqual([]);
  });
  it("repete zero vezes a mesma origem e aceita um pedido distinto da mesma categoria", () => {
    expect(automaticPendingRows([clear, clear, { ...clear, source_id: "pedido-2" }], activation)
      .map(row => row.source_message_id)).toEqual(["pedido-1", "pedido-2"]);
  });
});
