import { Link } from 'react-router';
import { useProgressStore } from '../progress/progress';
import { Avatar } from './Avatar';

/** Perfil activo en la barra de arriba; lleva a Ajustes para cambiarlo. */
export function ProfileBadge() {
  const profile = useProgressStore((state) => state.profiles.find((item) => item.id === state.profileId));
  if (!profile) return null;
  return (
    <Link to="/ajustes#perfiles" className="flex items-center rounded-full text-xs text-texto-2 hover:text-texto" title={`${profile.nombre} · cambiar de perfil`}>
      <Avatar name={profile.avatar} className="size-7 text-sm" />
      <span className="sr-only">{profile.nombre}</span>
    </Link>
  );
}
