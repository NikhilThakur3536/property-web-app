export const getRolePrefix = (): string => {
  if (typeof window === "undefined") return "/domain"; 

  const role = localStorage.getItem("userRole");

  if (role === "buildingManager") {
    return "/buildingManager";
  }

  return "/domain";
};