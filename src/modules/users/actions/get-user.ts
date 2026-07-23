import { db } from "../../../db";
export class GetUserAction {
  static async execute(id: string) {
    const user = await db.query.users.findFirst({
      where: { id: id },
    });

    return user;
  }
}
