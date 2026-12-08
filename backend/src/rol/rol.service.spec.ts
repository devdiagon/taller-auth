import { ConflictException, NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { RolService } from './rol.service';
import { Rol } from './entities/rol.entity';
import { CreateRolDto } from './dto/create-rol.dto';
import { UpdateRolDto } from './dto/update-rol.dto';

describe('RolService', () => {
  let service: RolService;
  let repo: {
    create: jest.MockedFunction<(dto: CreateRolDto) => Rol>;
    save: jest.MockedFunction<(rol: Rol) => Promise<Rol>>;
    find: jest.MockedFunction<() => Promise<Rol[]>>;
    findOneBy: jest.MockedFunction<(where: Partial<Rol>) => Promise<Rol | null>>;
    remove: jest.MockedFunction<(rol: Rol) => Promise<void>>;
  };

  const ejemplo = (): Rol => ({
    idRol: '3f1c2b7e-8a4d-4c19-9e2a-5b6d7f8a9c01',
    nombre: 'Administrador',
    descripcion: 'Acceso total al sistema',
    estado: true,
  });

  beforeEach(async () => {
    jest.clearAllMocks();
    repo = {
      create: jest.fn(),
      save: jest.fn(),
      find: jest.fn(),
      findOneBy: jest.fn(),
      remove: jest.fn(),
    };
    const module: TestingModule = await Test.createTestingModule({
      providers: [RolService, { provide: getRepositoryToken(Rol), useValue: repo }],
    }).compile();

    service = module.get<RolService>(RolService);
  });

  it('C01: crea y guarda un rol', async () => {
    // ARRANGE
    const rol = ejemplo();
    const dto: CreateRolDto = {
      nombre: rol.nombre,
      descripcion: rol.descripcion ?? undefined,
    };
    repo.create.mockReturnValue(rol);
    repo.save.mockResolvedValue(rol);

    // ACT
    const resultado = await service.create(dto);

    // ASSERT
    expect(repo.create).toHaveBeenCalledWith(dto);
    expect(repo.save).toHaveBeenCalledWith(rol);
    expect(resultado).toEqual(rol);
  });

  it('C02: rechaza la creación cuando faltan datos obligatorios', async () => {
    // ARRANGE
    const dto = { descripcion: 'Sin nombre' } as CreateRolDto;
    const incompleto = { descripcion: 'Sin nombre' } as Rol;
    const error = { code: '23502' };
    repo.create.mockReturnValue(incompleto);
    repo.save.mockRejectedValue(error);

    // ACT
    const resultado = service.create(dto);

    // ASSERT
    await expect(resultado).rejects.toBe(error);
    expect(repo.create).toHaveBeenCalledWith(dto);
    expect(repo.save).toHaveBeenCalledWith(incompleto);
  });

  it('C03: lista todos los roles', async () => {
    // ARRANGE
    const roles = [ejemplo()];
    repo.find.mockResolvedValue(roles);

    // ACT
    const resultado = await service.findAll();

    // ASSERT
    expect(repo.find).toHaveBeenCalledTimes(1);
    expect(resultado).toEqual(roles);
  });

  it('C04: propaga el error del repositorio al listar', async () => {
    // ARRANGE
    const error = new Error('Fallo de conexión');
    repo.find.mockRejectedValue(error);

    // ACT
    const resultado = service.findAll();

    // ASSERT
    await expect(resultado).rejects.toBe(error);
    expect(repo.find).toHaveBeenCalledTimes(1);
  });

  it('C05: devuelve un rol por su ID', async () => {
    // ARRANGE
    const rol = ejemplo();
    repo.findOneBy.mockResolvedValue(rol);

    // ACT
    const resultado = await service.findOne(rol.idRol);

    // ASSERT
    expect(repo.findOneBy).toHaveBeenCalledWith({ idRol: rol.idRol });
    expect(resultado).toEqual(rol);
  });

  it('C06: rechaza un ID que no existe', async () => {
    // ARRANGE
    const id = ejemplo().idRol;
    repo.findOneBy.mockResolvedValue(null);

    // ACT
    const resultado = service.findOne(id);

    // ASSERT
    await expect(resultado).rejects.toThrow(NotFoundException);
    expect(repo.findOneBy).toHaveBeenCalledWith({ idRol: id });
  });

  it('C07: actualiza y guarda un rol', async () => {
    // ARRANGE
    const rol = ejemplo();
    const dto: UpdateRolDto = { descripcion: 'Nueva descripción' };
    const actualizado: Rol = { ...ejemplo(), descripcion: 'Nueva descripción' };
    repo.findOneBy.mockResolvedValue(rol);
    repo.save.mockResolvedValue(actualizado);

    // ACT
    const resultado = await service.update(rol.idRol, dto);

    // ASSERT
    expect(repo.findOneBy).toHaveBeenCalledWith({ idRol: rol.idRol });
    expect(repo.save).toHaveBeenCalledWith(actualizado);
    expect(resultado).toEqual(actualizado);
  });

  it('C08: rechaza una actualización con nombre duplicado', async () => {
    // ARRANGE
    const rol = ejemplo();
    const dto: UpdateRolDto = { nombre: 'Usuario' };
    repo.findOneBy.mockResolvedValue(rol);
    repo.save.mockRejectedValue({ code: '23505' });

    // ACT
    const resultado = service.update(rol.idRol, dto);

    // ASSERT
    await expect(resultado).rejects.toThrow(ConflictException);
    expect(repo.save).toHaveBeenCalledWith({ ...ejemplo(), ...dto });
  });

  it('C09: elimina un rol existente', async () => {
    // ARRANGE
    const rol = ejemplo();
    repo.findOneBy.mockResolvedValue(rol);
    repo.remove.mockResolvedValue(undefined);

    // ACT
    const resultado = await service.remove(rol.idRol);

    // ASSERT
    expect(repo.findOneBy).toHaveBeenCalledWith({ idRol: rol.idRol });
    expect(repo.remove).toHaveBeenCalledWith(rol);
    expect(resultado).toEqual({ deleted: true, id: rol.idRol });
  });

  it('C10: rechaza eliminar un rol con registros relacionados', async () => {
    // ARRANGE
    const rol = ejemplo();
    repo.findOneBy.mockResolvedValue(rol);
    repo.remove.mockRejectedValue({ code: '23503' });

    // ACT
    const resultado = service.remove(rol.idRol);

    // ASSERT
    await expect(resultado).rejects.toThrow(ConflictException);
    expect(repo.remove).toHaveBeenCalledWith(rol);
  });
});
