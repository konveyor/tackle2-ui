import { useLocation } from "react-router";

const useIsArchetype = () => useLocation().pathname.includes("/archetypes/");

export default useIsArchetype;
