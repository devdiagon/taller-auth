import { Test, TestingModule } from '@nestjs/testing';
import { RolController } from './rol.controller';
import { RolService } from './rol.service';
import { CreateRolDto } from './dto/create-rol.dto';
import { UpdateRolDto } from './dto/update-rol.dto';

describe('RolController', () => {
  let controller: RolController;
  const service = {
    create: jest.fn(),
    findAll: jest.fn(),
    findOne: jest.fn(),
    update: jest.fn(),
    remove: jest.fn(),
  };
  const id = '3f1c2b7e-8a4d-4c19-9e2a-5b6d7f8a9c01';

  beforeEach(async () => {
    jest.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      controllers: [RolController],
      providers: [{ provide: RolService, useValue: service }],
    }).compile();

    controller = module.get<RolController>(RolController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  it('delega create al servicio', async () => {
    const dto: CreateRolDto = { nombre: 'Administrador' };
    service.create.mockResolvedValue({ idRol: id, ...dto });
    await expect(controller.create(dto)).resolves.toEqual({ idRol: id, ...dto });
    expect(service.create).toHaveBeenCalledWith(dto);
  });

  it('delega findAll al servicio', async () => {
    service.findAll.mockResolvedValue([]);
    await expect(controller.findAll()).resolves.toEqual([]);
    expect(service.findAll).toHaveBeenCalledTimes(1);
  });

  it('delega findOne al servicio', async () => {
    service.findOne.mockResolvedValue({ idRol: id });
    await expect(controller.findOne(id)).resolves.toEqual({ idRol: id });
    expect(service.findOne).toHaveBeenCalledWith(id);
  });

  it('delega update al servicio', async () => {
    const dto: UpdateRolDto = { descripcion: 'Nueva' };
    service.update.mockResolvedValue({ idRol: id, ...dto });
    await expect(controller.update(id, dto)).resolves.toEqual({ idRol: id, ...dto });
    expect(service.update).toHaveBeenCalledWith(id, dto);
  });

  it('delega remove al servicio', async () => {
    service.remove.mockResolvedValue({ deleted: true, id });
    await expect(controller.remove(id)).resolves.toEqual({ deleted: true, id });
    expect(service.remove).toHaveBeenCalledWith(id);
  });
});
