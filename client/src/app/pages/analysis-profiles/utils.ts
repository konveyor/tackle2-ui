import { Archetype, TargetProfile } from "@app/api/models";

export interface ArchetypeTargetProfileUsage {
  archetype: Archetype;
  targetProfiles: TargetProfile[];
}

/**
 * Find the archetypes whose target profiles reference the given analysis
 * profile, along with the target profiles that do the referencing.
 */
export const getAnalysisProfileUsage = (
  archetypes: Archetype[],
  analysisProfileId: number | undefined
): ArchetypeTargetProfileUsage[] => {
  if (analysisProfileId === undefined) return [];

  return archetypes.flatMap((archetype) => {
    const targetProfiles = (archetype.profiles ?? []).filter(
      (targetProfile) => targetProfile.analysisProfile?.id === analysisProfileId
    );
    return targetProfiles.length > 0 ? [{ archetype, targetProfiles }] : [];
  });
};
