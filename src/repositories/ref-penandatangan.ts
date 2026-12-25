import { RefPenandatangan } from "@/models";
import { BaseRepository } from "./base-repository";

export class RefPenandatanganRepository extends BaseRepository<RefPenandatangan> {
  constructor() {
    super(RefPenandatangan);
  }
}
