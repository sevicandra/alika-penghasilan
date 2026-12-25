import { Request, Response } from "express";
import { Op } from "sequelize";
import { asyncHandler } from "@/middlewares/async-handler.middleware";
import { InternalServerError, InvalidRequestError, NotFoundError } from "@/utils/errors";
import { successResponse } from "@/helpers/respose.helper";
import { sortBuilder } from "@/helpers/sequelizer.helper";
import { RefPenandatangan } from "@/repositories";

export const RefPenandatanganControllerV1 = {
  getAll: asyncHandler(async (req: Request, res: Response) => {
    const limit = parseInt(req.query.limit as string) || undefined;
    const offset = parseInt(req.query.offset as string) || undefined;
    const search = (req.query.keyword as string) || undefined;
    const where: any = {};
    if (search) {
      where[Op.or] = {
        nmsatker: {
          [Op.like]: `%${search}%`,
        },
        kdsatker: {
          [Op.like]: `%${search}%`,
        },
      };
    }
    const sort = req.query.sort as string;
    const order = sortBuilder(sort);
    const { items: data, pagination } = await RefPenandatangan.findAllWithPagination({
      where,
      limit,
      offset,
      order,
    });

    successResponse(res, "Success get all referensi penandatangan", data, pagination);
  }),

  count: asyncHandler(async (req: Request, res: Response) => {
    const search = (req.query.keyword as string) || undefined;
    const where: any = {};
    if (search) {
      where[Op.or] = {
        nmsatker: {
          [Op.like]: `%${search}%`,
        },
        kdsatker: {
          [Op.like]: `%${search}%`,
        },
      };
    }
    const count = await RefPenandatangan.count({
      where,
    });

    successResponse(res, "Success count referensi penandatangan", { count });
  }),

  getById: asyncHandler(async (req: Request, res: Response) => {
    const { id } = req.params;
    if (typeof id !== "string") {
      throw new InvalidRequestError("Invalid request");
    }
    const data = await RefPenandatangan.findById(id);
    if (!data) {
      throw new NotFoundError("Data not found");
    }
    successResponse(res, "Success get referensi penandatangan", data);
  }),

  create: asyncHandler(
    async (req: Request, res: Response) => {
      const t = req.transaction;
      if (!t) {
        throw new InternalServerError("Transaction not found");
      }
      const { kdsatker, id_jabatan, jenis } = req.body;
      const data = await RefPenandatangan.create({
        kdsatker,
        id_jabatan,
        jenis,
      });

      successResponse(res, "Success create referensi penandatangan", data);
    },
    {
      useTransaction: true,
    }
  ),

  update: asyncHandler(
    async (req: Request, res: Response) => {
      const t = req.transaction;
      if (!t) {
        throw new InternalServerError("Transaction not found");
      }
      const { id } = req.params;
      if (typeof id !== "string") {
        throw new InvalidRequestError("Invalid request");
      }
      const { kdsatker, id_jabatan, jenis } = req.body;

      const data = await RefPenandatangan.updateById(
        id,
        {
          kdsatker,
          id_jabatan,
          jenis,
        },
        t
      );

      successResponse(res, "Success update referensi penandatangan", data);
    },
    {
      useTransaction: true,
    }
  ),

  delete: asyncHandler(
    async (req: Request, res: Response) => {
      const t = req.transaction;
      if (!t) {
        throw new InternalServerError("Transaction not found");
      }
      const { id } = req.params;
      if (typeof id !== "string") {
        throw new InvalidRequestError("Invalid request");
      }
      const data = await RefPenandatangan.deleteOne(
        {
          where: {
            id: id,
          },
        },
        t
      );
      successResponse(res, "Success delete referensi penandatangan", data);
    },
    {
      useTransaction: true,
    }
  ),
};
