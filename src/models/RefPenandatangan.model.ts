import { BelongsTo, DataTypes, Model, Optional } from "sequelize";
import sequelize from "@/config/db.config";
import DataSatker from "./DataSatker.model";

type RefPenandatanganAttributes = {
  id: number;
  kdsatker: string;
  jenis: "KP4" | "SKP";
  id_jabatan: string;
};

type RefPenandatanganCreationAttributes = Optional<RefPenandatanganAttributes, "id">;

class RefPenandatangan
  extends Model<RefPenandatanganAttributes, RefPenandatanganCreationAttributes>
  implements RefPenandatanganAttributes
{
  public id!: number;
  public kdsatker!: string;
  public jenis!: "KP4" | "SKP";
  public id_jabatan!: string;

  public Satker!: DataSatker;

  public static associations: {
    Satker: BelongsTo<RefPenandatangan, DataSatker>;
  };
}

RefPenandatangan.init(
  {
    id: {
      type: DataTypes.INTEGER.UNSIGNED,
      autoIncrement: true,
      primaryKey: true,
    },
    kdsatker: {
      type: DataTypes.STRING(6),
      allowNull: false,
      references: {
        model: "data_satker",
        key: "kdsatker",
      },
      unique: {
        name: "ref_penandatangan_unique",
        msg: "Penandatangan sudah ada",
      },
      onDelete: "CASCADE",
      onUpdate: "CASCADE",
    },
    jenis: {
      type: DataTypes.ENUM("KP4", "SKP"),
      allowNull: false,
      unique: {
        name: "ref_penandatangan_unique",
        msg: "Penandatangan sudah ada",
      },
    },
    id_jabatan: {
      type: DataTypes.STRING(50),
      allowNull: false,
    },
  },
  {
    sequelize,
    tableName: "ref_penandatangan",
    timestamps: false,
    modelName: "RefPenandatangan",
    indexes: [
      {
        type: "UNIQUE",
        fields: ["jenis", "kdsatker"],
        name: "ref_penandatangan_unique",
      },
    ],
  }
);

export default RefPenandatangan;
