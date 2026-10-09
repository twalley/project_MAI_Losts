using MAI_Losts_Domain.Entities;
using System;
using System.Collections.Generic;
using System.Text;

namespace MAI_Losts_Applications.EntitiesDTO
{
    internal class UserPortfolioDTO
    {
        public int UserId { get; set; }
        public List<Post> Posts { get; set; }
    }
}
