import { describe, it, expect } from "vitest";
import { managerDirectory } from "@/lib/manager-directory";

describe("dashboard manager portfolio filter", () => {
  const roster = [{user_id:"netto",full_name:"Netto"},{user_id:"murillo",full_name:"Murillo"}];
  const clients = [
    ...Array.from({length:9},()=>({manager_user_id:"netto",gestor_responsavel:"Netto"})),
    ...Array.from({length:6},()=>({manager_user_id:"netto",gestor_responsavel:"Netto Monge"})),
    ...Array.from({length:4},()=>({manager_user_id:"murillo",gestor_responsavel:"Murillo"})),
    ...Array.from({length:3},()=>({manager_user_id:"murillo",gestor_responsavel:"Murilo Araújo"})),
  ];
  it("shows one choice per user and includes the entire portfolio in each selection",()=>{
    const directory=managerDirectory(clients,roster);
    expect(directory.options).toEqual([{value:"user:murillo",label:"Murillo"},{value:"user:netto",label:"Netto"}]);
    expect(clients.filter(g=>directory.keyFor(g)==="user:netto")).toHaveLength(15);
    expect(clients.filter(g=>directory.keyFor(g)==="user:murillo")).toHaveLength(7);
  });
  it("keeps IDs stable while the roster loads or a profile is renamed",()=>{
    const before=managerDirectory(clients), after=managerDirectory(clients,[{user_id:"netto",full_name:"Netto atualizado"}]);
    expect(before.options).toHaveLength(2);
    expect(clients.map(before.keyFor)).toEqual(clients.map(after.keyFor));
  });
  it("never merges distinct users just because they share a name",()=>{
    const groups=[{manager_user_id:"one",gestor_responsavel:"Netto"},{manager_user_id:"two",gestor_responsavel:"Netto"},{gestor_responsavel:"Netto"}];
    const directory=managerDirectory(groups);
    expect(directory.options).toHaveLength(3);
    expect(directory.keyFor(groups[2])).toBe("legacy:netto");
  });
  it("preserves unmatched legacy names and resolves only unambiguous exact aliases",()=>{
    const directory=managerDirectory([...clients,{gestor_responsavel:"Outra pessoa"}],roster);
    expect(directory.keyFor({gestor_responsavel:"  NETTO MONGE "})).toBe("user:netto");
    expect(directory.keyFor({gestor_responsavel:"Outra pessoa"})).toBe("legacy:outra pessoa");
    expect(directory.keyFor({gestor_responsavel:null})).toBeNull();
  });
});
