using MAI_Losts_Domain.Entities;

namespace MAI_Losts_API.Services;

public static class CampusLocations
{
    public static readonly string[] Buildings = [
        "ГУК (Главный учебный корпус)", "ГАК (Главный административный корпус)",
        "Корпус № 1", "Корпус № 2", "Корпус № 3", "Корпус № 4", "Корпус № 7", "Корпус № 22", "Корпус № 24",
        "Корпус на ул. Оршанская, д. 3"
    ];
    public static string Building(string location) => location.Split(" · ")[0];
    public static IQueryable<Post> Filter(IQueryable<Post> query, string? building, string? floor)
    {
        if (!string.IsNullOrEmpty(building))
        {
            if (building == "Другое")
                foreach (var known in Buildings)
                    query = query.Where(post => post.Location != known && !post.Location.StartsWith(known + " · "));
            else if (Buildings.Contains(building))
                query = query.Where(post => post.Location == building || post.Location.StartsWith(building + " · "));
            else throw new ApiProblem(400, "Выберите корпус из списка");
        }
        if (!string.IsNullOrEmpty(floor))
        {
            if (!int.TryParse(floor, out var number) || number < 0 || number > 7) throw new ApiProblem(400, "Этаж — от 0 до 7");
            var marker = number == 0 ? " · территория" : $" · {number} этаж";
            query = query.Where(post => post.Location.Contains(marker));
        }
        return query;
    }
}
