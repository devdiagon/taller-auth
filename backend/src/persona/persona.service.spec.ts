import { ConflictException, NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { PersonaService } from './persona.service';
import { Persona } from './entities/persona.entity';
import { CreatePersonaDto } from './dto/create-persona.dto';
import { UpdatePersonaDto } from './dto/update-persona.dto';

describe('PersonaService', () => {
  let service: PersonaService;
  let repo: {
    create: jest.MockedFunction<(dto: CreatePersonaDto) => Persona>;
    save: jest.MockedFunction<(persona: Persona) => Promise<Persona>>;
    find: jest.MockedFunction<() => Promise<Persona[]>>;
    findOneBy: jest.MockedFunction<(where: Partial<Persona>) => Promise<Persona | null>>;
    update: jest.MockedFunction<(id: string, dto: Partial<Persona>) => Promise<Persona>>;
    remove: jest.MockedFunction<(persona: Persona) => Promise<void>>;
  };

  const ejemplo = (): Persona => ({
    idPersona: '9aa196a0-ec63-4bfd-a3f0-ea3002db8f4b',
    nombres: 'Frederick',
    apellidos: 'Tipán',
    identificacion: '1234567890',
    correo: 'fredo@test.com',
    telefono: '0987654321',
    estado: true,
  })

  beforeEach(async () => {
    jest.clearAllMocks();
    repo =  {
      create: jest.fn(),
      save: jest.fn(),
      find: jest.fn(),
      findOneBy: jest.fn(),
      update: jest.fn(),
      remove: jest.fn(),
    }
    const module: TestingModule = await Test.createTestingModule({
      providers: [PersonaService, { provide: getRepositoryToken(Persona), useValue: repo }],
    }).compile();

    service = module.get<PersonaService>(PersonaService);
  });

  it('C01: crea y guarda una persona', async () => {
    // ARRANG
    const persona = ejemplo();
    const dto: CreatePersonaDto = {
      nombres: persona.nombres,
      apellidos: persona.apellidos,
      identificacion: persona.identificacion,
      correo: persona.correo,
      telefono: persona.telefono ?? undefined,
    };
    repo.create.mockReturnValue(persona);
    repo.save.mockResolvedValue(persona);

    // ACT
    const resultado = await service.create(dto);

    // ASSERT
    expect(repo.create).toHaveBeenCalledWith(dto);
    expect(repo.save).toHaveBeenCalledWith(persona);
    expect(resultado).toEqual(persona);
  });

  it('C02: rechaza la creación cuando faltan datos obligatorios', async () => {
    // ARRANGE
    const { idPersona, nombres, ...datos } = ejemplo();
    const dto = { ...datos, telefono: datos.telefono ?? undefined } as CreatePersonaDto;
    const incompleta = { ...datos } as Persona;
    const error = { code: '23502' };
    repo.create.mockReturnValue(incompleta);
    repo.save.mockRejectedValue(error);

    // ACT
    const resultado = service.create(dto);

    // ASSERT
    await expect(resultado).rejects.toBe(error);
    expect(repo.create).toHaveBeenCalledWith(dto);
    expect(repo.save).toHaveBeenCalledWith(incompleta);
  });

  it('C03: lista todas las personas', async () => {
    // ARRANGE
    const personas = [ejemplo()];
    repo.find.mockResolvedValue(personas);

    // ACT
    const resultado = await service.findAll();

    // ASSERT
    expect(repo.find).toHaveBeenCalledTimes(1);
    expect(resultado).toEqual(personas);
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

  it('C05: devuelve una persona por su ID', async () => {
    // ARRANGE
    const persona = ejemplo();
    repo.findOneBy.mockResolvedValue(persona);

    // ACT
    const resultado = await service.findOne(persona.idPersona);

    // ASSERT
    expect(repo.findOneBy).toHaveBeenCalledWith({ idPersona: persona.idPersona });
    expect(resultado).toEqual(persona);
  });

  it('C06: rechaza un ID que no existe', async () => {
    // ARRANGE
    const id = ejemplo().idPersona;
    repo.findOneBy.mockResolvedValue(null);

    // ACT
    const resultado = service.findOne(id);

    // ASSERT
    await expect(resultado).rejects.toThrow(NotFoundException);
    expect(repo.findOneBy).toHaveBeenCalledWith({ idPersona: id });
  });

  it('C07: actualiza y guarda una persona', async () => {
    // ARRANGE
    const persona = ejemplo();
    const dto: UpdatePersonaDto = { correo: 'nuevo@test.com' };
    const actualizada: Persona = { ...ejemplo(), correo: 'nuevo@test.com' };
    repo.findOneBy.mockResolvedValue(persona);
    repo.save.mockResolvedValue(actualizada);

    // ACT
    const resultado = await service.update(persona.idPersona, dto);

    // ASSERT
    expect(repo.findOneBy).toHaveBeenCalledWith({ idPersona: persona.idPersona });
    expect(repo.save).toHaveBeenCalledWith(actualizada);
    expect(resultado).toEqual(actualizada);
  });

  it('C08: rechaza una actualización con identificación duplicada', async () => {
    // ARRANGE
    const persona = ejemplo();
    const dto: UpdatePersonaDto = { identificacion: '0000000000' };
    repo.findOneBy.mockResolvedValue(persona);
    repo.save.mockRejectedValue({ code: '23505' });

    // ACT
    const resultado = service.update(persona.idPersona, dto);

    // ASSERT
    await expect(resultado).rejects.toThrow(ConflictException);
    expect(repo.save).toHaveBeenCalledWith({ ...ejemplo(), ...dto });
  });

  it('C09: elimina una persona existente', async () => {
    // ARRANGE
    const persona = ejemplo();
    repo.findOneBy.mockResolvedValue(persona);
    repo.remove.mockResolvedValue(undefined);

    // ACT
    const resultado = await service.remove(persona.idPersona);

    // ASSERT
    expect(repo.findOneBy).toHaveBeenCalledWith({ idPersona: persona.idPersona });
    expect(repo.remove).toHaveBeenCalledWith(persona);
    expect(resultado).toEqual({ deleted: true, id: persona.idPersona });
  });

  it('C10: rechaza eliminar una persona con registros relacionados', async () => {
    // ARRANGE
    const persona = ejemplo();
    repo.findOneBy.mockResolvedValue(persona);
    repo.remove.mockRejectedValue({ code: '23503' });

    // ACT
    const resultado = service.remove(persona.idPersona);

    // ASSERT
    await expect(resultado).rejects.toThrow(ConflictException);
    expect(repo.remove).toHaveBeenCalledWith(persona);
  });
});
