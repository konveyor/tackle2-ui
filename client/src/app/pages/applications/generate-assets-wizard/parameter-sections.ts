import { Generator } from "@app/api/models";

/** A collapsible group of top-level properties owned by one generator. */
export interface ParameterSection {
  id: string;
  title: string;
  propertyKeys: string[];
}

export interface ParameterSections {
  /** Sections in generator order; each property belongs to exactly one section. */
  sections: ParameterSection[];
  /** Keys declared by more than one generator. */
  sharedKeys: Set<string>;
}

/**
 * Groups generator parameters into one section per generator.
 *
 * `combineSchemas` assigns properties in generator order and overwrites
 * duplicates, so the last generator that declares a key supplies its definition
 * (type/default/description) in the combined schema. Each key is therefore
 * grouped under that generator, and keys declared by more than one generator are
 * reported so the UI can warn that a single value applies to all of them.
 */
export const buildParameterSections = (
  generators: Generator[]
): ParameterSections => {
  const declarers = new Map<string, number>();
  const ownerIdByKey = new Map<string, number>();

  generators.forEach((generator) => {
    Object.keys(generator.params?.properties ?? {}).forEach((key) => {
      declarers.set(key, (declarers.get(key) ?? 0) + 1);
      ownerIdByKey.set(key, generator.id);
    });
  });

  const sections = generators
    .map((generator) => ({
      id: String(generator.id),
      title: generator.name,
      propertyKeys: Object.keys(generator.params?.properties ?? {}).filter(
        (key) => ownerIdByKey.get(key) === generator.id
      ),
    }))
    .filter((section) => section.propertyKeys.length > 0);

  const sharedKeys = new Set(
    [...declarers].filter(([, count]) => count > 1).map(([key]) => key)
  );

  return { sections, sharedKeys };
};
