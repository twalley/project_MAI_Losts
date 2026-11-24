using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace MAI_Losts_Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class NormalizeAccessories : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.Sql("UPDATE Posts SET Category = 'Accessories' WHERE Category = 'Bags'");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.Sql("UPDATE Posts SET Category = 'Bags' WHERE Category = 'Accessories'");
        }
    }
}
