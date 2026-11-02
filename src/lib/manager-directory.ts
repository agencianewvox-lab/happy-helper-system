type ManagedClient = { manager_user_id?: string | null; gestor_responsavel?: string | null };
type Manager = { user_id: string; full_name: string };
const normalize = (name: string) => name.trim().normalize("NFKC").toLocaleLowerCase("pt-BR");

// A user's ID defines their portfolio. Names are display labels and legacy fallback only.
export function managerDirectory(clients: ManagedClient[], managers: Manager[] = []) {
  const names = new Map(managers.map(person => [person.user_id, person.full_name.trim()]));
  const aliases = new Map<string, Set<string>>();
  const remember = (name: string | null | undefined, id: string) => {
    if (!name?.trim()) return;
    const key = normalize(name);
    const ids = aliases.get(key) || new Set<string>();
    ids.add(id);
    aliases.set(key, ids);
  };
  managers.forEach(person => remember(person.full_name, person.user_id));
  clients.forEach(client => {
    if (client.manager_user_id) remember(client.gestor_responsavel, client.manager_user_id);
  });
  const keyFor = (client: ManagedClient): string | null => {
    if (client.manager_user_id) return `user:${client.manager_user_id}`;
    if (!client.gestor_responsavel?.trim()) return null;
    const alias = normalize(client.gestor_responsavel);
    const ids = aliases.get(alias);
    return ids?.size === 1 ? `user:${[...ids][0]}` : `legacy:${alias}`;
  };
  const labels = new Map<string, string>();
  clients.forEach(client => {
    const key = keyFor(client);
    if (!key) return;
    const label = (key.startsWith("user:") && names.get(key.slice(5))) || client.gestor_responsavel?.trim() || "Gestor sem nome";
    if (!labels.has(key)) labels.set(key, label);
  });
  return {
    keyFor,
    options: [...labels].map(([value, label]) => ({ value, label })).sort((a, b) => a.label.localeCompare(b.label, "pt-BR") || a.value.localeCompare(b.value)),
  };
}
