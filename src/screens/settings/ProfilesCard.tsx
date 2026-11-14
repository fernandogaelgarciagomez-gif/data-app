import { useState } from 'react';
import {
  AVATARS,
  chooseProfile,
  createProfile,
  deleteProfile,
  renameProfile,
  toastError,
  useProgressStore,
  type Avatar as AvatarName,
} from '../../progress/progress';
import { Avatar } from '../../ui/Avatar';
import { Button } from '../../ui/Button';
import { Card } from '../../ui/Card';

function AvatarPicker({ value, onChange }: { value: AvatarName; onChange: (avatar: AvatarName) => void }) {
  return (
    <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Avatar">
      {AVATARS.map((avatar) => (
        <button
          key={avatar}
          type="button"
          role="radio"
          aria-checked={value === avatar}
          aria-label={avatar}
          onClick={() => onChange(avatar)}
          className={`rounded-full transition ${value === avatar ? 'ring-2 ring-acento' : 'opacity-60 hover:opacity-100'}`}
        >
          <Avatar name={avatar} className="size-10 text-lg" />
        </button>
      ))}
    </div>
  );
}

/** Perfiles de esta computadora (docs/modulos/12-cuentas.md): cada uno con su progreso. */
export function ProfilesCard() {
  const { profiles, profileId } = useProgressStore();
  const [editing, setEditing] = useState<number | 'new' | null>(null);
  const [name, setName] = useState('');
  const [avatar, setAvatar] = useState<AvatarName>('oso');
  const [confirmDelete, setConfirmDelete] = useState<number | null>(null);

  const startEdit = (id: number | 'new') => {
    const profile = profiles.find((item) => item.id === id);
    setEditing(id);
    setName(profile?.nombre ?? '');
    setAvatar((profile?.avatar as AvatarName) ?? 'estrella');
    setConfirmDelete(null);
  };

  const save = async () => {
    if (editing === 'new') {
      const id = await createProfile(name, avatar);
      await chooseProfile(id);
    } else if (editing !== null) await renameProfile(editing, name, avatar);
    setEditing(null);
  };

  return (
    <Card title="Perfiles" className="lg:col-span-2">
      <div id="perfiles" className="space-y-3">
        <p className="text-sm text-texto-2">Cada perfil tiene su propio progreso. Las cuentas en línea llegan cuando se conecte Supabase.</p>
        <ul className="divide-y divide-linea/60">
          {profiles.map((profile) => (
            <li key={profile.id} className="flex flex-wrap items-center gap-3 py-2">
              <Avatar name={profile.avatar} />
              <span className="font-titulo">{profile.nombre}</span>
              {profile.id === profileId && <span className="font-datos text-sm text-acento">ACTIVO</span>}
              <div className="ml-auto flex flex-wrap gap-2">
                {profile.id !== profileId && (
                  <Button variant="secondary" className="px-3! py-1.5!" onClick={() => void chooseProfile(profile.id!).catch(toastError('No se pudo abrir ese perfil.'))}>
                    Usar
                  </Button>
                )}
                <Button variant="secondary" className="px-3! py-1.5!" onClick={() => startEdit(profile.id!)}>
                  Editar
                </Button>
                {profiles.length > 1 &&
                  (confirmDelete === profile.id ? (
                    <Button variant="secondary" className="px-3! py-1.5! text-error!" onClick={() => void deleteProfile(profile.id!).then(() => setConfirmDelete(null), toastError('No se pudo borrar el perfil.'))}>
                      ¿Borrar {profile.nombre} y su progreso? Sí
                    </Button>
                  ) : (
                    <Button variant="secondary" className="px-3! py-1.5!" onClick={() => setConfirmDelete(profile.id!)}>
                      Borrar
                    </Button>
                  ))}
              </div>
            </li>
          ))}
        </ul>

        {editing !== null ? (
          <div className="space-y-3 rounded-md border border-linea p-4">
            <label className="flex flex-col gap-1 text-sm">
              <span className="etiqueta">Nombre</span>
              <input
                className="rounded-md border border-linea bg-superficie-2 px-3 py-2 text-texto"
                value={name}
                maxLength={24}
                autoFocus
                onChange={(event) => setName(event.target.value)}
              />
            </label>
            <AvatarPicker value={avatar} onChange={setAvatar} />
            <div className="flex gap-2">
              <Button onClick={() => void save().catch(toastError('No se pudo guardar el perfil.'))}>{editing === 'new' ? 'Crear perfil' : 'Guardar'}</Button>
              <Button variant="secondary" onClick={() => setEditing(null)}>
                Cancelar
              </Button>
            </div>
          </div>
        ) : (
          <Button variant="secondary" onClick={() => startEdit('new')}>
            + Agregar perfil
          </Button>
        )}
      </div>
    </Card>
  );
}
