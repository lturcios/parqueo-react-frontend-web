// Maps the API's user-management errors (English) to messages for the panel.
const messages: Record<string, string> = {
  'user not found': 'No se encontró el usuario.',
  'a user with this email already exists': 'Ya existe un usuario con ese correo.',
  'you cannot change your own role or status': 'No puedes cambiar tu propio rol ni desactivarte.',
  'use your own password change to set your password': 'Para tu contraseña usa "Cambiar contraseña".',
  'at least one active admin is required': 'Debe quedar al menos un administrador activo.',
  'the current password is incorrect': 'La contraseña actual no es correcta.',
  'the location does not belong to your institution': 'La ubicación no pertenece a tu institución.',
  'email is required': 'El correo es obligatorio.',
  'email is not valid': 'El correo no es válido.',
  'email must have at most 120 characters': 'El correo admite hasta 120 caracteres.',
  'name is required': 'El nombre es obligatorio.',
  'name must have at most 120 characters': 'El nombre admite hasta 120 caracteres.',
  'name contains unsupported characters': 'El nombre tiene caracteres no admitidos.',
  'role must be admin, supervisor or operador': 'Selecciona un rol válido.',
  'password must have at least 8 characters': 'La contraseña debe tener al menos 8 caracteres.',
  'password must have at most 72 bytes': 'La contraseña es demasiado larga.',
  'location is required': 'Selecciona una ubicación.',
  'nothing to update': 'No hay cambios para guardar.',
  Forbidden: 'Solo un administrador puede hacer esto.',
};

export function userErrorMessage(err: any, fallback: string): string {
  const message: string | undefined = err?.response?.data?.error;
  return (message && messages[message]) || fallback;
}
